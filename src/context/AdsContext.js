// src/context/AdsContext.js - FINAL FIX - Ads + Wallet + UPI + VOXO FREE
import React, { createContext, useContext, useState } from 'react';

const AdsContext = createContext();

// ✅ FIX - Ye bahar export hona chahiye, isi ko AdsManager / Shorts / VideoDetail dhoondh rahe the
export const isVoxoCompany = (name) => {
  if (!name) return false;
  const n = String(name).trim().toLowerCase().replace(/\s/g, '');
  return n === 'voxo' || n === 'voxoapp' || n === 'voxo.in' || n === 'voxoindia' || n === 'nexo' || n === 'nexoofficial' || n === 'nexoapp';
};

// ✅ FIX - BINA AD POST KE KOI AD NAHI CHALEGA
// Pehle yahan 4 dummy ads the (Nexo Premium, Raipur Chai, Fashion Hub, Code Academy)
// Isiliye bina post kiye hi long video me ad chal raha tha.
// Ab khali hai - Jab tak AdsManager se ad post nahi hoga, feedAds khali rahega, ad nahi chalega.
const INITIAL_ADS = [];

export function AdsProvider({ children }) {
  const [ads, setAds] = useState(INITIAL_ADS);
  const [wallet, setWallet] = useState(0);
  const [upiId, setUpiId] = useState('');
  const [isUpiConnected, setIsUpiConnected] = useState(false);
  const [txns, setTxns] = useState([]);

  const addAd = (ad) => setAds(p => [ad, ...p]);
  const updateAd = (id, patch) => setAds(p => p.map(a => a.id === id ? { ...a, ...patch } : a));
  const deleteAd = (id) => setAds(p => p.filter(a => a.id !== id));

  // ✅ Feed wale alag, Shorts wale alag - Sirf Active wale hi Home / Shorts / Video me dikhenge
  const feedAds = ads.filter(a => a.placement === 'Feed' && a.status === 'Active');
  const shortsAds = ads.filter(a => a.placement === 'Shorts' && a.status === 'Active');

  // ✅ CHARGE LOGIC - Voxo = 0 Rs, Baki = Rs 0.08 / view
  const chargeForViews = (ad, views) => {
    if (!ad) return { charged: 0, message: 'No Ad' };
    // VOXO - Kabhi charge nahi, kabhi UPI nahi
    if (isVoxoCompany(ad.company)) return { charged: 0, message: 'VOXO - FREE, No Charge' };
    // UPI nahi hai toh charge mat karo
    if (!isUpiConnected) return { charged: 0, message: 'UPI NOT CONNECTED', needUpi: true };
    const cost = Math.round(views * 0.08);
    if (wallet < cost) return { charged: 0, message: 'WALLET LOW', needRecharge: true };
    setWallet(w => w - cost);
    setTxns(p => [{ id: 't' + Date.now(), label: `Ad Spend - ${views} Views - ${ad.title}`, amount: cost, type: 'debit', date: 'Today' }, ...p]);
    // Spent bhi badhao taaki AdsManager me dikhe
    setAds(p => p.map(a => a.id === ad.id ? { ...a, spent: a.spent + cost, views: a.views + views } : a));
    return { charged: cost, message: `Rs ${cost} kata` };
  };

  return (
    <AdsContext.Provider value={{
      ads, setAds, addAd, updateAd, deleteAd,
      feedAds, shortsAds,
      wallet, setWallet,
      txns, setTxns,
      upiId, setUpiId,
      isUpiConnected, setIsUpiConnected,
      isVoxoCompany, chargeForViews
    }}>
      {children}
    </AdsContext.Provider>
  );
}

export const useAds = () => useContext(AdsContext);