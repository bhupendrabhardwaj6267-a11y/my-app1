import React, { createContext, useContext, useState } from 'react';

const SavedContext = createContext();

export const SavedProvider = ({ children }) => {
  const [savedPosts, setSavedPosts] = useState([]);

  const savePost = (post) => {
    setSavedPosts(prev => {
      if(prev.find(p => p.id === post.id)) return prev;
      return [post, ...prev];
    });
  };

  const unsavePost = (id) => {
    setSavedPosts(prev => prev.filter(p => p.id !== id));
  };

  return (
    <SavedContext.Provider value={{ savedPosts, savePost, unsavePost }}>
      {children}
    </SavedContext.Provider>
  );
};

export const useSaved = () => useContext(SavedContext);
