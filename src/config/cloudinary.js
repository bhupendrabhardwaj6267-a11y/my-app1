const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith('video/');
    const isAudio = file.mimetype.startsWith('audio/');
    return {
      folder: 'nexo-app',
      // ✅ FIX - pehle sirf jpg tha, ab video + audio bhi aayega
      resource_type: 'auto',
      allowed_formats: ['jpg', 'png', 'jpeg', 'mp4', 'mov', 'mp3', 'wav', 'm4a'],
      // ✅ FIX - video / audio ko alag folder me, taaki mix karne me aasan ho
      public_id: `${isVideo ? 'video' : isAudio ? 'audio' : 'image'}_${Date.now()}`,
    };
  },
});

module.exports = { cloudinary, storage };