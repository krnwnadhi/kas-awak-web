import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  DEFAULT_WALLETS,
  DEFAULT_USERS,
  SEED_TRANSACTIONS,
  SEED_INVESTMENTS,
  SEED_EVENTS,
} from '../data/seedData';
import { supabase, isSupabaseConfigured, pingSupabaseKeepAlive } from '../lib/supabaseClient';
import { IS_PRODUCTION } from '../config/env';

const FinanceContext = createContext(null);

const STORAGE_KEYS = {
  USER: 'kas_awak_current_user',
  TX: 'kas_awak_transactions',
  WALLETS: 'kas_awak_wallets',
  INV: 'kas_awak_investments',
  EVENTS: 'kas_awak_events',
  USERS: 'kas_awak_users',
  BUDGETS: 'kas_awak_budgets',
  TEMPLATES: 'kas_awak_templates',
  LAST_PING: 'kas_awak_last_ping',
};

const DEFAULT_BUDGETS = {
  'Makan & Jajan': 3000000,
  'Kebutuhan Arkana': 1000000,
  'Hunian & Utilitas': 1500000,
  'Transportasi': 800000,
  'Belanja & Pribadi': 1000000,
  'Keluarga & Sosial': 1000000,
  'Kesehatan': 500000,
  'Olahraga & Hiburan': 500000,
};

const DEFAULT_TEMPLATES = [
  { id: 'tpl-1', title: 'Gaji ASN', type: 'income', category: 'Gaji & Tunjangan', wallet_name: 'BSB', amount: 3924100, notes: 'Gaji bulanan rutin' },
  { id: 'tpl-2', title: 'Susu & Popok Arkana', type: 'expense', category: 'Kebutuhan Arkana', wallet_name: 'BSI AWAK', amount: 450000, notes: 'Kebutuhan bulanan' },
  { id: 'tpl-3', title: 'Top Up OVO', type: 'transfer', category: 'Mutasi Dompet', wallet_name: 'BSI AWAK', to_wallet_name: 'OVO', amount: 200000, notes: 'Transport & jajan' },
  { id: 'tpl-4', title: 'Bulanan Orang Tua', type: 'expense', category: 'Keluarga & Sosial', wallet_name: 'BSI AWAK', amount: 500000, notes: 'Rutin bulanan' },
  { id: 'tpl-5', title: 'Paket Internet & Listrik', type: 'expense', category: 'Hunian & Utilitas', wallet_name: 'SeaBank', amount: 250000, notes: 'Tagihan rutin' },
];

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function FinanceProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() =>
    IS_PRODUCTION && isSupabaseConfigured ? null : loadLocal(STORAGE_KEYS.USER, null)
  );
  const [authChecking, setAuthChecking] = useState(() =>
    Boolean(isSupabaseConfigured && supabase)
  );

  const [users, setUsers] = useState(() => loadLocal(STORAGE_KEYS.USERS, DEFAULT_USERS));
  const [wallets, setWallets] = useState(() =>
    loadLocal(STORAGE_KEYS.WALLETS, IS_PRODUCTION ? [] : DEFAULT_WALLETS)
  );
  const [transactions, setTransactions] = useState(() =>
    loadLocal(STORAGE_KEYS.TX, IS_PRODUCTION ? [] : SEED_TRANSACTIONS)
  );
  const [investments, setInvestments] = useState(() =>
    loadLocal(STORAGE_KEYS.INV, IS_PRODUCTION ? [] : SEED_INVESTMENTS)
  );
  const [eventExpenses, setEventExpenses] = useState(() =>
    loadLocal(STORAGE_KEYS.EVENTS, IS_PRODUCTION ? [] : SEED_EVENTS)
  );
  const [budgets, setBudgets] = useState(() => loadLocal(STORAGE_KEYS.BUDGETS, DEFAULT_BUDGETS));
  const [templates, setTemplates] = useState(() =>
    loadLocal(STORAGE_KEYS.TEMPLATES, DEFAULT_TEMPLATES)
  );
  const [lastPing, setLastPing] = useState(() => loadLocal(STORAGE_KEYS.LAST_PING, null));
  const [syncLoading, setSyncLoading] = useState(false);

  // Toast global (misal untuk notifikasi berhasil login)
  const [globalToast, setGlobalToast] = useState({ open: false, severity: 'success', msg: '' });
  const showToast = (msg, severity = 'success') => setGlobalToast({ open: true, severity, msg });
  const closeToast = () => setGlobalToast((prev) => ({ ...prev, open: false }));

  // Restore sesi Supabase otomatis saat reload halaman
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    const mapSupabaseUser = (sbUser) => {
      if (!sbUser) return null;
      const email = sbUser.email || '';
      const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      return (
        matched || {
          id: sbUser.id,
          name: sbUser.user_metadata?.full_name || email.split('@')[0],
          email,
          role: 'admin',
          avatar: (email[0] || 'U').toUpperCase(),
          allowedWallets: ['ALL'],
        }
      );
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setCurrentUser(mapSupabaseUser(session.user));
      } else if (IS_PRODUCTION) {
        setCurrentUser(null);
      }
      setAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser(mapSupabaseUser(session.user));
      } else if (IS_PRODUCTION) {
        setCurrentUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [users]);

  // Cache lokal
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.TX, JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets)); }, [wallets]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.INV, JSON.stringify(investments)); }, [investments]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(eventExpenses)); }, [eventExpenses]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets)); }, [budgets]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates)); }, [templates]);

  // Tarik data terbaru dari Supabase (dengan paginasi agar tidak terpotong 1.000 baris)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser) return;
    let active = true;

    async function fetchAllTransactions() {
      const pageSize = 1000;
      let allRows = [];
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .order('date', { ascending: false })
          .range(from, from + pageSize - 1);

        if (error) throw error;
        if (!data || data.length === 0) break;

        allRows = allRows.concat(data);
        if (data.length < pageSize) break;
        from += pageSize;
      }
      return allRows;
    }

    async function fetchCloud() {
      setSyncLoading(true);
      try {
        const [wRes, allTx, iRes, eRes] = await Promise.all([
          supabase.from('wallets').select('*'),
          fetchAllTransactions(),
          supabase.from('investments').select('*').order('start_date', { ascending: false }),
          supabase.from('event_expenses').select('*').order('date', { ascending: false }),
        ]);
        if (!active) return;
        if (wRes.data?.length) setWallets(wRes.data);
        if (allTx) setTransactions(allTx);
        if (iRes.data) setInvestments(iRes.data);
        if (eRes.data) setEventExpenses(eRes.data);
      } catch (err) {
        console.error('Gagal sync Supabase:', err);
      } finally {
        if (active) setSyncLoading(false);
      }
    }
    fetchCloud();
    return () => {
      active = false;
    };
  }, [currentUser]);

  const computedWallets = useMemo(() => {
    const map = {};
    wallets.forEach((w) => {
      map[w.name] = { ...w, currentBalance: Number(w.initial_balance) || 0 };
    });

    transactions.forEach((t) => {
      if (!t.id?.startsWith('tx-user-')) return;
      const amt = Number(t.amount) || 0;
      if (t.type === 'income' && map[t.wallet_name]) {
        map[t.wallet_name].currentBalance += amt;
      } else if (t.type === 'expense' && map[t.wallet_name]) {
        map[t.wallet_name].currentBalance -= amt;
      } else if (t.type === 'transfer') {
        if (map[t.wallet_name]) map[t.wallet_name].currentBalance -= amt;
        if (t.to_wallet_name && map[t.to_wallet_name]) {
          map[t.to_wallet_name].currentBalance += amt;
        }
      }
    });

    return Object.values(map);
  }, [wallets, transactions]);

  const visibleWallets = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin') return computedWallets;
    return computedWallets.filter((w) => currentUser.allowedWallets?.includes(w.name));
  }, [computedWallets, currentUser]);

  const visibleTransactions = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin') return transactions;
    const allowed = new Set(currentUser.allowedWallets || []);
    return transactions.filter((t) => allowed.has(t.wallet_name));
  }, [transactions, currentUser]);

  const loginQuick = (userObj) => {
    setCurrentUser(userObj);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userObj));
    showToast(`Selamat datang, ${userObj.name}!`, 'success');
  };

  const loginSupabase = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase belum dikonfigurasi pada Environment Variables.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const userObj = matched || {
      id: data.user.id,
      name: data.user.user_metadata?.full_name || email.split('@')[0],
      email,
      role: 'admin',
      avatar: email[0].toUpperCase(),
      allowedWallets: ['ALL'],
    };
    loginQuick(userObj);
    return userObj;
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    localStorage.removeItem(STORAGE_KEYS.USER);
  };

  // --- TRANSAKSI (ADD, SPLIT, UPDATE/EDIT, DELETE, RESTORE/UNDO) ---
  const addTransaction = async (txInput) => {
    const newTx = {
      ...txInput,
      id: txInput.id || `tx-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recorded_by: txInput.recorded_by || currentUser?.name?.split(' ')[0] || 'Adhi',
    };
    setTransactions((prev) =>
      [newTx, ...prev].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    );
    if (isSupabaseConfigured && supabase) {
      await supabase.from('transactions').upsert([newTx]);
    }
    return newTx;
  };

  const updateTransaction = async (id, updatedFields) => {
    let mergedTx = null;
    setTransactions((prev) =>
      prev
        .map((t) => {
          if (t.id === id) {
            mergedTx = { ...t, ...updatedFields };
            return mergedTx;
          }
          return t;
        })
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    );
    if (isSupabaseConfigured && supabase && mergedTx) {
      await supabase
        .from('transactions')
        .update({
          date: mergedTx.date,
          title: mergedTx.title,
          type: mergedTx.type,
          category: mergedTx.category,
          wallet_name: mergedTx.wallet_name,
          to_wallet_name: mergedTx.to_wallet_name,
          amount: mergedTx.amount,
          notes: mergedTx.notes,
        })
        .eq('id', id);
    }
    return mergedTx;
  };

  const deleteTransaction = async (id) => {
    const target = transactions.find((t) => t.id === id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('transactions').delete().eq('id', id);
    }
    return target;
  };

  const restoreTransaction = async (txObj) => {
    if (!txObj) return;
    return addTransaction(txObj);
  };

  // --- DOMPET ---
  const reconcileWallet = async (walletId, actualBalance) => {
    setWallets((prev) =>
      prev.map((w) =>
        w.id === walletId ? { ...w, initial_balance: Number(actualBalance) } : w
      )
    );
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('wallets')
        .update({ initial_balance: Number(actualBalance) })
        .eq('id', walletId);
    }
  };

  // --- BUDGETING ---
  const updateBudget = (category, limitAmount) => {
    setBudgets((prev) => ({ ...prev, [category]: Math.max(0, Number(limitAmount) || 0) }));
  };

  // --- TEMPLATES (TRANSAKSI RUTIN) ---
  const addTemplate = (tpl) => {
    setTemplates((prev) => [...prev, { ...tpl, id: `tpl-${Date.now()}` }]);
  };

  const deleteTemplate = (id) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
  };

  // --- INVESTASI (ADD, UPDATE/EDIT, TOGGLE STATUS + CASH-IN SYNC, DELETE, RESTORE) ---
  const addInvestment = async (invInput) => {
    const newInv = { ...invInput, id: invInput.id || `inv-${Date.now()}` };
    setInvestments((prev) => [newInv, ...prev]);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('investments').upsert([newInv]);
    }
    return newInv;
  };

  const updateInvestment = async (id, updatedFields) => {
    let mergedInv = null;
    setInvestments((prev) =>
      prev.map((i) => {
        if (i.id === id) {
          mergedInv = { ...i, ...updatedFields };
          return mergedInv;
        }
        return i;
      })
    );
    if (isSupabaseConfigured && supabase && mergedInv) {
      await supabase
        .from('investments')
        .update({
          name: mergedInv.name,
          asset_type: mergedInv.asset_type,
          start_date: mergedInv.start_date,
          due_date: mergedInv.due_date || null,
          principal_amount: mergedInv.principal_amount,
          remaining_principal: mergedInv.remaining_principal,
          expected_return_pct: mergedInv.expected_return_pct ?? 0,
          realized_profit: mergedInv.realized_profit ?? 0,
          unit_info: mergedInv.unit_info || '',
          status: mergedInv.status,
          notes: mergedInv.notes || '',
        })
        .eq('id', id);
    }
    return mergedInv;
  };

  const updateInvestmentStatus = async (id, status, cashInOptions = null) => {
    const targetInv = investments.find((i) => i.id === id);
    let nextRemaining = 0;
    let nextProfit = Number(targetInv?.realized_profit) || 0;

    if (status === 'Lunas') {
      nextRemaining = 0;
      if (cashInOptions?.profitAmount > 0) {
        nextProfit += Number(cashInOptions.profitAmount);
      }
    } else {
      nextRemaining =
        Number(targetInv?.remaining_principal) > 0
          ? Number(targetInv.remaining_principal)
          : Number(targetInv?.principal_amount) || 0;
    }

    setInvestments((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, status, remaining_principal: nextRemaining, realized_profit: nextProfit }
          : i
      )
    );

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('investments')
        .update({ status, remaining_principal: nextRemaining, realized_profit: nextProfit })
        .eq('id', id);
    }

    // Fitur 6: Sinkronisasi otomatis pencairan investasi ke Dompet
    if (status === 'Lunas' && cashInOptions?.recordToWallet && targetInv) {
      const today = new Date().toISOString().slice(0, 10);
      const walletName = cashInOptions.walletName || 'BSI AWAK';
      const principalReturn = Number(cashInOptions.principalReturn) || 0;
      const profitAmount = Number(cashInOptions.profitAmount) || 0;

      if (principalReturn > 0) {
        await addTransaction({
          date: today,
          title: `Pengembalian Modal: ${targetInv.name}`,
          type: 'income',
          category: 'Pengembalian Modal',
          wallet_name: walletName,
          to_wallet_name: null,
          amount: principalReturn,
          notes: `Pencairan otomatis dari pelunasan investasi`,
        });
      }
      if (profitAmount > 0) {
        await addTransaction({
          date: today,
          title: `Laba Investasi: ${targetInv.name}`,
          type: 'income',
          category: 'Laba Investasi/Proyek',
          wallet_name: walletName,
          to_wallet_name: null,
          amount: profitAmount,
          notes: `Bagi hasil otomatis dari pelunasan investasi`,
        });
      }
    }
  };

  const deleteInvestment = async (id) => {
    const target = investments.find((i) => i.id === id);
    setInvestments((prev) => prev.filter((i) => i.id !== id));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('investments').delete().eq('id', id);
    }
    return target;
  };

  const restoreInvestment = async (invObj) => {
    if (!invObj) return;
    return addInvestment(invObj);
  };

  // --- KEGIATAN ---
  const addEventExpense = async (evtInput) => {
    const newEvt = { ...evtInput, id: evtInput.id || `evt-${Date.now()}` };
    setEventExpenses((prev) => [newEvt, ...prev]);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('event_expenses').upsert([newEvt]);
    }
    return newEvt;
  };

  const toggleEventStatus = async (id) => {
    let nextStatus = 'Lunas';
    setEventExpenses((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          nextStatus = e.status === 'Lunas' ? 'Belum Reimburse' : 'Lunas';
          return { ...e, status: nextStatus };
        }
        return e;
      })
    );
    if (isSupabaseConfigured && supabase) {
      await supabase.from('event_expenses').update({ status: nextStatus }).eq('id', id);
    }
  };

  const deleteEventExpense = async (id) => {
    const target = eventExpenses.find((e) => e.id === id);
    setEventExpenses((prev) => prev.filter((e) => e.id !== id));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('event_expenses').delete().eq('id', id);
    }
    return target;
  };

  const restoreEventExpense = async (evtObj) => {
    if (!evtObj) return;
    return addEventExpense(evtObj);
  };

  const addUserProfile = (profile) => {
    setUsers((prev) => [...prev, { ...profile, id: `u-${Date.now()}` }]);
  };

  // --- IMPORT EXCEL & HAPUS DATA IMPORT / RESET ---
  const importParsedExcelData = async (
    { transactions: newTx, investments: newInv, eventExpenses: newEvt, detectedWallets },
    options = { replaceImportedFirst: false }
  ) => {
    if (options.replaceImportedFirst) {
      await clearImportedData();
    }

    setWallets((prev) => {
      const existingNames = new Set(prev.map((w) => w.name));
      const extras = detectedWallets
        .filter((name) => !existingNames.has(name))
        .map((name, i) => ({
          id: `w-imp-${Date.now()}-${i}`,
          name,
          owner: 'Bersama',
          type: 'bank',
          initial_balance: 0,
          color: '#475569',
        }));
      return [...prev, ...extras];
    });

    // Gabungkan dengan transaksi manual user agar tidak hilang
    setTransactions((prev) => {
      const manualOnly = prev.filter((t) => t.id?.startsWith('tx-user-'));
      const map = new Map();
      newTx.forEach((t) => map.set(t.id, t));
      manualOnly.forEach((t) => map.set(t.id, t));
      return Array.from(map.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    });

    if (newInv.length > 0) {
      setInvestments((prev) => {
        const map = new Map(prev.map((i) => [i.id, i]));
        newInv.forEach((i) => map.set(i.id, i));
        return Array.from(map.values());
      });
    }
    if (newEvt.length > 0) {
      setEventExpenses((prev) => {
        const map = new Map(prev.map((e) => [e.id, e]));
        newEvt.forEach((e) => map.set(e.id, e));
        return Array.from(map.values());
      });
    }

    if (isSupabaseConfigured && supabase) {
      for (let i = 0; i < newTx.length; i += 200) {
        await supabase.from('transactions').upsert(newTx.slice(i, i + 200));
      }
      if (newInv.length > 0) await supabase.from('investments').upsert(newInv);
      if (newEvt.length > 0) await supabase.from('event_expenses').upsert(newEvt);
    }
  };

  /**
   * Menghapus HANYA data hasil import Excel (menjaga transaksi manual yg diinput di web)
   */
  const clearImportedData = async () => {
    setTransactions((prev) => prev.filter((t) => t.id?.startsWith('tx-user-')));
    setInvestments((prev) => prev.filter((i) => !i.notes?.includes('Diimpor dari sheet')));
    setEventExpenses((prev) => prev.filter((e) => !e.notes?.includes('Diimpor dari sheet')));

    if (isSupabaseConfigured && supabase) {
      await supabase.from('transactions').delete().not('id', 'like', 'tx-user-%');
      await supabase.from('investments').delete().like('notes', 'Diimpor dari sheet%');
      await supabase.from('event_expenses').delete().like('notes', 'Diimpor dari sheet%');
    }
  };

  /**
   * Reset total seluruh transaksi, investasi, dan kegiatan (jika ingin mulai bersih dari nol)
   */
  const clearAllFinancialData = async () => {
    setTransactions([]);
    setInvestments([]);
    setEventExpenses([]);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('transactions').delete().neq('id', '');
      await supabase.from('investments').delete().neq('id', '');
      await supabase.from('event_expenses').delete().neq('id', '');
    }
  };

  const triggerKeepAlive = async () => {
    const res = await pingSupabaseKeepAlive();
    setLastPing(res.timestamp);
    localStorage.setItem(STORAGE_KEYS.LAST_PING, JSON.stringify(res.timestamp));
    return res;
  };

  return (
    <FinanceContext.Provider
      value={{
        currentUser,
        authChecking,
        users,
        wallets: visibleWallets,
        allWallets: computedWallets,
        transactions: visibleTransactions,
        investments,
        eventExpenses,
        budgets,
        templates,
        lastPing,
        syncLoading,
        isSupabaseConfigured,
        globalToast,
        showToast,
        closeToast,
        loginQuick,
        loginSupabase,
        logout,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        restoreTransaction,
        reconcileWallet,
        updateBudget,
        addTemplate,
        deleteTemplate,
        addInvestment,
        updateInvestment,
        updateInvestmentStatus,
        deleteInvestment,
        restoreInvestment,
        addEventExpense,
        toggleEventStatus,
        deleteEventExpense,
        restoreEventExpense,
        addUserProfile,
        importParsedExcelData,
        clearImportedData,
        clearAllFinancialData,
        triggerKeepAlive,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export const useFinance = () => useContext(FinanceContext);
