// الحقول التي تحتاجها بطاقة المنتج في القوائم فقط (الرئيسية، الأقسام، البحث، المقترحات).
// الافتراضي يجلب كل صور الخيارات والمخزون: 2.7MB لـ100 منتج بدل ~0.25MB، وكان سبب بطء الصفحة الرئيسية.
export const PREVIEW_FIELDS = "id,title,subtitle,handle,thumbnail,metadata,created_at,images.url,*variants.calculated_price"