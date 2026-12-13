// File: ProfileStore.js - FINAL FIXED - Bug Fixed - Cover / Location Login pe gayab nahi hoga + Remove bhi kaam karega
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'nexo_profile_v1';

// ✅ FIX - photo, email, gender, birthdate, website, otherLinks add kiya - pehle ye field hi nahi the
let cache = { name: '', username: '', bio: '', location: '', link: '', website: '', email: '', phone: '', gender: '', birthdate: '', avatar: null, photo: null, cover: null, interests: [], otherLinks: [], instagram: '', youtube: '', twitter: '', facebook: '', twitch: '', linkedin: '', followers: 0, following: 0, postsCount: 0, followersList: [], followingList: [] };
let listeners = [];
let loaded = false;
let loadingPromise = null;

function notify() {
  listeners.forEach((cb) => { try { cb({ ...cache }); } catch (e) {} });
}

export function getProfile() {
  return { ...cache };
}

export function subscribeProfile(cb) {
  listeners.push(cb);
  try { cb({ ...cache }); } catch (e) {}
  return () => { listeners = listeners.filter((x) => x !== cb); };
}

export async function loadProfile(force = false) {
  if (loaded && !force) return { ...cache };
  if (loadingPromise && !force) return loadingPromise;
  loadingPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // ✅ FIX - BUG YAHI THA - Purana save hua followers/following mat lo
        // FollowStore hi asli count hai, ProfileStore ka purana 4 ab kabhi nahi aayega
        delete parsed.followers;
        delete parsed.following;
        delete parsed.followersList;
        delete parsed.followingList;
        cache = { ...cache, ...parsed, followers: 0, following: 0, followersList: [], followingList: [] };
        // ✅ FIX - Agar load hote time cover photo me hai to avatar me bhi daal do, taaki dono jagah dikhe
        if (cache.photo && !cache.avatar) cache.avatar = cache.photo;
        if (cache.avatar && !cache.photo) cache.photo = cache.avatar;
      }
    } catch (e) {}
    loaded = true;
    loadingPromise = null;
    notify();
    return { ...cache };
  })();
  return loadingPromise;
}

// ✅ FIX - YAHI THA ASLI BUG - Pehle !patch.cover likha tha, isliye Remove Cover kabhi kaam nahi karta tha
// Sahi logic: undefined = purana rakho, null / '' = jan ke hataya hai, hata do
// Ye helper dono setProfile + updateProfile me kaam aayega
const mergeKeepUndefined = (oldCache, patch) => {
  const next = { ...oldCache };
  if (!patch) return next;
  for (const k of Object.keys(patch)) {
    // undefined hai to chhedo mat - purana hi rakho
    if (patch[k] === undefined) continue;
    next[k] = patch[k];
  }
  // ✅ FIX - name / fullName / handle / username / link / website ko ek jaisa rakho
  if (patch.name !== undefined) next.fullName = patch.name;
  if (patch.fullName !== undefined) next.name = patch.fullName;
  if (patch.username !== undefined) next.handle = patch.username ? '@' + String(patch.username).replace(/@/g, '') : patch.username;
  if (patch.handle !== undefined) next.username = String(patch.handle || '').replace(/@/g, '');
  if (patch.link !== undefined && patch.website === undefined) next.website = patch.link;
  if (patch.website !== undefined && patch.link === undefined) next.link = patch.website;
  // ✅ FIX - photo / avatar dono ko ek jaisa rakho, warna ek screen pe dikhega ek pe nahi
  // Sirf tab jab patch me photo/avatar aaya hai - undefined hai to purana mat chhedo
  if (patch.photo !== undefined && patch.avatar === undefined) next.avatar = patch.photo;
  if (patch.avatar !== undefined && patch.photo === undefined) next.photo = patch.avatar;
  return next;
};

// ✅ FIX - setProfile (Login) - Backend se jo aaya uspe bharosa karo
// Backend ne cover: null bheja to matlab Cover hat gaya hai, purana wapas mat lao
// Backend ne location: '' bheja to matlab Location hataya hai, purana wapas mat lao
// Sirf jab Backend ne field bheja hi nahi (undefined) tab purana rakho
export async function setProfile(patch) {
  if (!loaded) await loadProfile();
  if (!patch) return { ...cache };
  cache = mergeKeepUndefined(cache, patch);
  try { await AsyncStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {}
  notify();
  return { ...cache };
}

export async function updateProfile(patch) {
  if (!loaded) await loadProfile();
  if (!patch) return { ...cache };
  // ✅ FIX - updateProfile me bhi same - cover undefined hai to purana rakho, null hai to hi hatayo (Remove Cover wala case)
  // Pehle !patch.cover likha tha, isliye Remove Cover / Remove Location kabhi kaam nahi karta tha
  cache = mergeKeepUndefined(cache, patch);
  try { await AsyncStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {}
  notify();
  return { ...cache };
}

export async function saveProfile(patch) {
  return updateProfile(patch);
}

export async function setFollowCounts({ followers, following, followersList, followingList } = {}) {
  const patch = {};
  if (typeof followers === 'number') patch.followers = followers;
  if (typeof following === 'number') patch.following = following;
  if (Array.isArray(followersList)) { patch.followersList = followersList; patch.followers = followersList.length; }
  if (Array.isArray(followingList)) { patch.followingList = followingList; patch.following = followingList.length; }
  // ✅ FIX - Sirf bheje hue count ko compare karo, undefined se compare mat karo
  const sameFollowers = patch.followers === undefined || patch.followers === cache.followers;
  const sameFollowing = patch.following === undefined || patch.following === cache.following;
  if (sameFollowers && sameFollowing && !patch.followersList && !patch.followingList) return { ...cache };
  return updateProfile(patch);
}

export async function setPostsCount(count) {
  if (typeof count === 'number') {
    if (count === cache.postsCount) return { ...cache };
    return updateProfile({ postsCount: count });
  }
  return { ...cache };
}

export async function toggleFollowCount(isFollowing) {
  const next = Math.max(0, (cache.following || 0) + (isFollowing ? 1 : -1));
  if (next === cache.following) return { ...cache };
  return updateProfile({ following: next });
}

loadProfile().catch(() => {});

export async function resetProfile() {
  cache = { name: '', username: '', bio: '', location: '', link: '', website: '', email: '', phone: '', gender: '', birthdate: '', avatar: null, photo: null, cover: null, interests: [], otherLinks: [], instagram: '', youtube: '', twitter: '', facebook: '', twitch: '', linkedin: '', followers: 0, following: 0, postsCount: 0, followersList: [], followingList: [] };
  try { await AsyncStorage.removeItem(KEY); } catch (e) {}
  loaded = true;
  loadingPromise = null;
  notify();
  return { ...cache };
}