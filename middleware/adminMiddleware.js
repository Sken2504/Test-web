const adminMiddleware = (req, res, next) => {
    // Kiểm tra xem req.user có tồn tại (sau khi verifyToken) và role có phải là 'admin' không
    if (req.user && req.user.role === 'admin') {
        next(); 
    } else {
        res.status(403).json({ 
            message: 'Truy cập bị từ chối. Bạn không có quyền quản trị.' 
        });
    }
};

module.exports = adminMiddleware;