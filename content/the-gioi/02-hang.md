## Một năm ở Seoul – Hàng trong cửa hàng

Hàng bày trên kệ và bảng menu. Mỗi dòng: `- chữ Hàn = nghĩa · giá (won) · kệ`. Kệ phải có trên bản đồ (`MAP` trong `src/seoul/lib/map.js`): cửa hàng tiện lợi có `tu-lanh` (tủ lạnh), `ke-com` (đồ ăn), `ke-mi` (mì, bánh); quán cà phê bày hết trên bảng menu (`look`). Thêm `· mượn` ở cuối nếu tên món là từ mượn (커피, 바나나…): người học Nhập môn chỉ nhận danh sách mua từ các món này, vì đọc ra là đoán được nghĩa. Danh sách mua mỗi sáng lấy ngẫu nhiên 2 món của cửa hàng tiện lợi.

## Hàng: tien-loi
- 우유 = Sữa · 1.500 · tu-lanh
- 바나나우유 = Sữa chuối · 1.700 · tu-lanh
- 물 = Nước suối · 1.000 · tu-lanh
- 주스 = Nước ép (juice) · 2.000 · tu-lanh · mượn
- 콜라 = Cô-ca (cola) · 1.800 · tu-lanh · mượn
- 커피 = Cà phê lon · 1.900 · tu-lanh · mượn
- 아이스크림 = Kem (ice cream) · 1.500 · tu-lanh · mượn
- 김밥 = Kimbap · 3.000 · ke-com
- 삼각김밥 = Cơm nắm tam giác · 1.400 · ke-com
- 샌드위치 = Bánh sandwich · 3.500 · ke-com · mượn
- 햄버거 = Bánh hamburger · 3.800 · ke-com · mượn
- 바나나 = Chuối (banana) · 2.500 · ke-com · mượn
- 도시락 = Cơm hộp · 5.000 · ke-com
- 라면 = Mì gói · 1.200 · ke-mi
- 빵 = Bánh mì ngọt · 2.000 · ke-mi
- 과자 = Bánh snack · 1.500 · ke-mi
- 초콜릿 = Sô-cô-la · 1.300 · ke-mi · mượn

## Hàng: ca-phe
- 아이스 아메리카노 = Americano đá · 4.500 · look
- 카페라테 = Cà phê sữa (latte) · 5.000 · look
- 녹차라테 = Trà xanh sữa · 5.500 · look

## Hàng: quan-an
- 김치찌개 = Canh kimchi · 9.000 · look
- 된장찌개 = Canh tương đậu · 9.000 · look
- 비빔밥 = Cơm trộn · 10.000 · look
