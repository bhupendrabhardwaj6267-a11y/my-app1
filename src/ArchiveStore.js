// ArchiveStore.js - SavedStore jaisa hi, bas Archived ke liye
let archived = {}; // { 'id': post }
let listeners = [];
const notify = () => { const list = Object.values(archived); listeners.forEach(cb => cb(list)); };

export const isArchived = (id) => !!archived[String(id)];
export const getArchived = () => Object.values(archived);
export const getArchivedCount = () => Object.keys(archived).length;
export const getArchivedPosts = () => Object.values(archived);

export const archivePost = (post) => {
  if (!post || post.id === undefined) return false;
  const id = String(post.id);
  archived[id] = {
    id,
    type: post.type || 'post', // post | video | shorts | text | poll | article | media | audio
    title: post.title || post.text || 'Archived Post',
    text: post.text || post.title || '',
    author: post.author || 'You',
    handle: post.handle || '',
    likes: post.likes || '0',
    image: post.image || post.thumbnail || post.cover || `https://picsum.photos/seed/${id}/600/600`,
    videoUrl: post.videoUrl || post.video || '',
    pollOptions: post.pollOptions || post.options || null,
    archivedAt: new Date().toISOString(),
  };
  notify();
  return true;
};

// ✅ Unarchive = Wapas Feed me bhejna
export const unarchivePost = (id) => {
  const post = archived[String(id)];
  delete archived[String(id)];
  notify();
  return post; // Isko wapas Feed me add kar lena
};
export const removeArchived = (id) => { delete archived[String(id)]; notify(); };
export const deleteArchived = (id) => { delete archived[String(id)]; notify(); };

export const subscribeArchived = (cb) => {
  listeners.push(cb);
  return () => { listeners = listeners.filter(l => l !== cb); };
};
