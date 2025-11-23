// Hiển thị thông báo khi người dùng nhấn "Thêm vào giỏ"
document.addEventListener("DOMContentLoaded", () => {
    const buttons = document.querySelectorAll(".btn");

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            alert(" Sản phẩm đã được thêm vào giỏ hàng!");
        });
    });

    console.log("ElectroShop script loaded successfully!");
});
