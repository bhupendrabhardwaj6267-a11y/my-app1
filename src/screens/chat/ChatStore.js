// src/screens/chat/ChatStore.js - FRONT SE DELETE - 100% SAFE
let listeners = [];

const INITIAL = [
  { id: '1', type: 'date', text: 'TODAY' },
  { id: '2', type: 'encrypt' },
  { id: '3', text: 'Heyy! 👋', time: '8:31 AM', me: false },
  { id: '4', text: "Hey! What's up?", time: '9:30 AM', me: true, status: 'seen' },
  { id: '5', text: 'Just checking in, are we still on for the shoot tomorrow', time: '9:32 AM', me: false },
  { id: '6', text: 'Yes, sure! 10 AM works perfect for me', time: '9:32 AM', me: true, status: 'seen' },
  { id: '7', text: 'Great see you then 🙂', time: '9:32 AM', me: false },
  { id: '8', type: 'image', image: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?w=800&q=80', time: '9:32 AM', me: false, caption: 'Ye wali location final hai' },
];

let messages = [...INITIAL];
let pendingDelete = null; // { ids: [], type: 'me' | 'everyone' | 'all' }

export function getMessages() { return messages; }
export function getPendingDelete() { return pendingDelete; }
export function clearPendingDelete() { pendingDelete = null; }

// ✅ ChatDetail se jab Delete dabayega, to ye chalega
export function requestDelete(ids, type) {
  pendingDelete = { ids: ids || [], type: type || 'me' };
  notify();
}

// ✅ DeleteChat se jab confirm karega, to ye asli delete karega
export function confirmDelete() {
  if (!pendingDelete) return;
  const { ids, type } = pendingDelete;
  if (type === 'all') {
    messages = messages.filter(m => m.type === 'date' || m.type === 'encrypt');
  } else if (type === 'everyone') {
    // Everyone ke liye - message ko "This message was deleted" bana do - International style
    messages = messages.map(m => ids.includes(m.id) ? { ...m, text: '🚫 This message was deleted', deleted: true, type: m.type === 'image' ? 'text' : m.type, image: undefined, caption: undefined } : m);
  } else {
    // For me - message gayab
    messages = messages.filter(m => !ids.includes(m.id));
  }
  pendingDelete = null;
  notify();
}

export function addMessage(msg) { messages = [...messages, msg]; notify(); }
export function resetChat() { messages = [...INITIAL]; pendingDelete = null; notify(); }

function notify() { listeners.forEach(fn => { try { fn(messages); } catch(e){} }); }
export function subscribeChat(fn) { listeners.push(fn); return () => { listeners = listeners.filter(x => x !== fn); }; }
