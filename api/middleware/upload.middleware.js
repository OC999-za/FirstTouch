const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
    destination(req, file, cb) {
        // Use req.path to detect which route is being used
        const currentPath = req.path || req.originalUrl;
        
        if (currentPath.includes('/highlight')) {
            cb(null, 'uploads/highlights');
        } else if (currentPath.includes('/match')) {
            cb(null, 'uploads/matches');
        } else {
            cb(null, 'uploads'); // fallback
        }
    },
    filename(req, file, cb) {
        const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueName + path.extname(file.originalname));
    }
});

function fileFilter(req, file, cb) {
    const allowedTypes = [
        "video/mp4",
        "video/quicktime",
        "video/x-msvideo",
    ];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Unsupported file type."), false);
    }
}

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 200 * 1024 * 1024 // 200 MB
    }
});

module.exports = upload;

