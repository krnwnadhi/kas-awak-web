import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  DEFAULT_WALLETS,
  DEFAULT_USERS,
  SEED_TRANSACTIONS,
  SEED_INVESTMENTS,
  SEED_EVENTS,
} from '../data/seedData';
import { supabase, isSupabaseConfigured, pingSupabaseKeepAlive } from '../lib/supabaseClient';

const FinanceContext = createContext(null);

const STORAGE_KEYS = {
  USER: 'kas_awak_current_user',
  TX: 'kas_awak_transactions',
  WALLETS: 'kas_awak_wallets',
  INV: 'kas_awak_investments',
  EVENTS: 'kas_awak_events',
  USERS: 'kas_awak_users',
  LAST_PING: 'kas_awak_last_ping',
};

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function FinanceProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => loadLocal(STORAGE_KEYS.USER, null));
  const [users, setUsers] = useState(() => loadLocal(STORAGE_KEYS.USERS, DEFAULT_USERS));
  const [wallets, setWallets] = useState(() => loadLocal(STORAGE_KEYS.WALLETS, DEFAULT_WALLETS));
  const [transactions, setTransactions] = useState(() => loadLocal(STORAGE_KEYS.TX, SEED_TRANSACTIONS));
  const [investments, setInvestments] = useState(() => loadLocal(STORAGE_KEYS.INV, SEED_INVESTMENTS));
  const [eventExpenses, setEventExpenses] = useState(() => loadLocal(STORAGE_KEYS.EVENTS, SEED_EVENTS));
  const [lastPing, setLastPing] = useState(() => loadLocal(STORAGE_KEYS.LAST_PING, null));
  const [syncLoading, setSyncLoading] = useState(false);

  // Simpan perubahan ke localStorage sebagai cache offline
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TX, JSON.stringify(transactions));
  }, [transactions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
  }, [wallets]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INV, JSON.stringify(investments));
  }, [investments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(eventExpenses));
  }, [eventExpenses]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);

  // Tarik data dari Supabase jika sudah dikonfigurasi dan user login
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser) return;
    let active = true;
    async function fetchCloud() {
      setSyncLoading(true);
      try {
        const [wRes, tRes, iRes, eRes] = await Promise.all([
          supabase.from('wallets').select('*'),
          supabase.from('transactions').select('*').order('date', { ascending: false }),
          supabase.from('investments').select('*').order('start_date', { ascending: false }),
          supabase.from('event_expenses').select('*').order('date', { ascending: false }),
        ]);
        if (!active) return;
        if (wRes.data?.length) setWallets(wRes.data);
        if (tRes.data) setTransactions(tRes.data);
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

  // Hitung saldo berjalan tiap dompet berdasarkan saldo awal + mutasi
  const computedWallets = useMemo(() => {
    const map = {};
    wallets.forEach((w) => {
      map[w.name] = { ...w, currentBalance: Number(w.initial_balance) || 0 };
    });

    // Untuk demo/seed, saldo awal di DEFAULT_WALLETS adalah saldo akhir Nov 2026,
    // sedangkan transaksi baru yang ditambahkan user (id diawali 'tx-user-') akan mengubah saldo secara live.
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

  // Filter dompet & transaksi sesuai Role User (Admin vs Anak)
  const visibleWallets = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin') return computedWallets;
    return computedWallets.filter((w) =>
      currentUser.allowedWallets?.includes(w.name)
    );
  }, [computedWallets, currentUser]);

  const visibleTransactions = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin') return transactions;
    const allowed = new Set(currentUser.allowedWallets || []);
    return transactions.filter((t) => allowed.has(t.wallet_name));
  }, [transactions, currentUser]);

  const loginQuick = (userObj) => {
    setCurrentUser(userObj);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userObj));
  };

  const loginSupabase = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase belum dikonfigurasi di file .env');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const userObj = matched || {
      id: data.user.id,
      name: email.split('@')[0],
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

  const addTransaction = async (txInput) => {
    const newTx = {
      ...txInput,
      id: `tx-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recorded_by: currentUser?.name?.split(' ')[0] || 'Adhi',
    };
    setTransactions((prev) => [newTx, ...prev]);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('transactions').insert([newTx]);
    }
    return newTx;
  };

  const deleteTransaction = async (id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('transactions').delete().eq('id', id);
    }
  };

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

  const addInvestment = async (invInput) => {
    const newInv = { ...invInput, id: `inv-${Date.now()}` };
    setInvestments((prev) => [newInv, ...prev]);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('investments').insert([newInv]);
    }
  };

  const updateInvestmentStatus = async (id, status) => {
    setInvestments((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, status, remaining_principal: status === 'Lunas' ? 0 : i.remaining_principal }
          : i
      )
    );
    if (isSupabaseConfigured && supabase) {
      await supabase.from('investments').update({ status }).eq('id', id);
    }
  };

  const addEventExpense = async (evtInput) => {
    const newEvt = { ...evtInput, id: `evt-${Date.now()}` };
    setEventExpenses((prev) => [newEvt, ...prev]);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('event_expenses').insert([newEvt]);
    }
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

  const addUserProfile = (profile) => {
    setUsers((prev) => [...prev, { ...profile, id: `u-${Date.now()}` }]);
  };

  const importParsedExcelData = async ({ transactions: newTx, investments: newInv, eventExpenses: newEvt, detectedWallets }) => {
    // Tambahkan dompet baru jika terdeteksi di Excel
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

    setTransactions(newTx);
    if (newInv.length > 0) setInvestments(newInv);
    if (newEvt.length > 0) setEventExpenses(newEvt);

    if (isSupabaseConfigured && supabase) {
      // Upload batch ke Supabase (potong per 200 baris agar ringan)
      for (let i = 0; i < newTx.length; i += 200) {
        await supabase.from('transactions').upsert(newTx.slice(i, i + 200));
      }
      if (newInv.length > 0) await supabase.from('investments').upsert(newInv);
      if (newEvt.length > 0) await supabase.from('event_expenses').upsert(newEvt);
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
        users,
        wallets: visibleWallets,
        allWallets: computedWallets,
        transactions: visibleTransactions,
        investments,
        eventExpenses,
        lastPing,
        syncLoading,
        isSupabaseConfigured,
        loginQuick,
        loginSupabase,
        logout,
        addTransaction,
        deleteTransaction,
        reconcileWallet,
        addInvestment,
        updateInvestmentStatus,
        addEventExpense,
        toggleEventStatus,
        addUserProfile,
        importParsedExcelData,
        triggerKeepAlive,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export const useFinance = () => useContext(FinanceContext);
