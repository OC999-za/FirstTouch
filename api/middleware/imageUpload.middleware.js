const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, "uploads/players");
    },

    filename(req, file, cb) {
        const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);

        cb(null, unique + path.extname(file.originalname));
    }
});

function fileFilter(req, file, cb) {

    const allowed = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "application/pdf"
    ];

    if (allowed.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG images and PDF files are allowed."));
    }
}

module.exports = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

