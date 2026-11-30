import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import { categoryNames } from '../data/sample.js';

const SKU_REGEX = /^[A-Z]{3}-\d{4}$/;

const DEFAULT_CATEGORIES = Object.entries(categoryNames).map(([id, name]) => ({
    id,
    name,
}));

const INITIAL_FORM = {
    name: '',
    sku: '',
    category: 'keyboard',
    price: '',
    stock: '0',
    status: 'active',
};

function validateForm(values) {
    const errors = {};
    const trimmedName = values.name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 100) {
        errors.name = 'Tên sản phẩm từ 3 đến 100 ký tự';
    }
    if (!SKU_REGEX.test(values.sku.trim())) {
        errors.sku = 'SKU có dạng ABC-1234 (3 chữ hoa, dấu gạch ngang, 4 chữ số)';
    }
    if (!values.category) {
        errors.category = 'Vui lòng chọn danh mục';
    }
    const priceNum = Number(values.price);
    if (values.price === '' || Number.isNaN(priceNum) || priceNum <= 0) {
        errors.price = 'Giá phải lớn hơn 0';
    }
    const stockNum = Number(values.stock);
    if (
        values.stock === '' ||
        Number.isNaN(stockNum) ||
        !Number.isInteger(stockNum) ||
        stockNum < 0
    ) {
        errors.stock = 'Tồn kho phải là số nguyên không âm';
    }
    if (!['active', 'inactive'].includes(values.status)) {
        errors.status = 'Trạng thái không hợp lệ';
    }
    return errors;
}

export default function ProductFormPage() {
    const { id } = useParams();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
    const [form, setForm] = useState(INITIAL_FORM);
    const [fieldErrors, setFieldErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [loading, setLoading] = useState(isEdit);
    const [loadError, setLoadError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let active = true;
        api
            .get('/categories')
            .then((res) => {
                if (active && Array.isArray(res.data) && res.data.length > 0) {
                    setCategories(res.data);
                }
            })
            .catch(() => {
                // Giữ danh mục mặc định nếu API danh mục lỗi
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!isEdit) return;
        let active = true;
        setLoading(true);
        setLoadError('');
        api
            .get(`/products/${id}`)
            .then((res) => {
                if (!active) return;
                const p = res.data;
                setForm({
                    name: p.name ?? '',
                    sku: p.sku ?? '',
                    category: p.category ?? 'keyboard',
                    price: p.price !== undefined ? String(p.price) : '',
                    stock: p.stock !== undefined ? String(p.stock) : '0',
                    status: p.status ?? 'active',
                });
            })
            .catch((err) => {
                if (!active) return;
                setLoadError(
                    err.response?.data?.message || 'Không tìm thấy sản phẩm hoặc lỗi tải dữ liệu.'
                );
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id, isEdit]);

    const handleChange = (field) => (e) => {
        const value = e.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => ({ ...prev, [field]: '' }));
        setSubmitError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errors = validateForm(form);
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return;
        }

        const payload = {
            name: form.name.trim(),
            sku: form.sku.trim(),
            category: form.category,
            price: Number(form.price),
            stock: Number(form.stock),
            status: form.status,
        };

        setSubmitting(true);
        setSubmitError('');
        try {
            if (isEdit) {
                await api.put(`/products/${id}`, payload);
            } else {
                await api.post('/products', payload);
            }
            navigate('/products');
        } catch (err) {
            const data = err.response?.data;
            if (data?.field) {
                setFieldErrors((prev) => ({ ...prev, [data.field]: data.message }));
            } else {
                setSubmitError(data?.message || 'Lưu sản phẩm thất bại. Vui lòng thử lại.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h1 className="page-title">
                    {isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}
                </h1>
                <Link to="/products" className="btn-secondary">
                    Quay lại
                </Link>
            </div>

            {loading && (
                <div className="state-box">
                    <p>Đang tải thông tin sản phẩm...</p>
                </div>
            )}

            {!loading && loadError && (
                <div className="state-box state-error" role="alert">
                    <p>{loadError}</p>
                    <Link to="/products" className="btn-secondary">
                        Về danh sách
                    </Link>
                </div>
            )}

            {!loading && !loadError && (
                <form className="form-card" onSubmit={handleSubmit} noValidate>
                    {submitError && (
                        <div className="form-banner-error" role="alert">
                            {submitError}
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="product-name">Tên sản phẩm</label>
                        <input
                            id="product-name"
                            name="name"
                            type="text"
                            value={form.name}
                            onChange={handleChange('name')}
                            placeholder="Ví dụ: Bàn phím cơ K87"
                        />
                        {fieldErrors.name && <p className="form-error">{fieldErrors.name}</p>}
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="product-sku">SKU</label>
                            <input
                                id="product-sku"
                                name="sku"
                                type="text"
                                value={form.sku}
                                onChange={handleChange('sku')}
                                placeholder="ABC-1234"
                            />
                            {fieldErrors.sku && <p className="form-error">{fieldErrors.sku}</p>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="product-category">Danh mục</label>
                            <select
                                id="product-category"
                                name="category"
                                value={form.category}
                                onChange={handleChange('category')}
                            >
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.category && (
                                <p className="form-error">{fieldErrors.category}</p>
                            )}
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="product-price">Giá (VNĐ)</label>
                            <input
                                id="product-price"
                                name="price"
                                type="number"
                                min="1"
                                value={form.price}
                                onChange={handleChange('price')}
                                placeholder="1290000"
                            />
                            {fieldErrors.price && (
                                <p className="form-error">{fieldErrors.price}</p>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="product-stock">Tồn kho</label>
                            <input
                                id="product-stock"
                                name="stock"
                                type="number"
                                min="0"
                                step="1"
                                value={form.stock}
                                onChange={handleChange('stock')}
                                placeholder="0"
                            />
                            {fieldErrors.stock && (
                                <p className="form-error">{fieldErrors.stock}</p>
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="product-status">Trạng thái</label>
                        <select
                            id="product-status"
                            name="status"
                            value={form.status}
                            onChange={handleChange('status')}
                        >
                            <option value="active">Đang bán</option>
                            <option value="inactive">Ngừng bán</option>
                        </select>
                        {fieldErrors.status && (
                            <p className="form-error">{fieldErrors.status}</p>
                        )}
                    </div>

                    <div className="form-actions">
                        <Link to="/products" className="btn-secondary">
                            Huỷ
                        </Link>
                        <button type="submit" className="btn-primary" disabled={submitting}>
                            {submitting
                                ? 'Đang lưu...'
                                : isEdit
                                    ? 'Cập nhật sản phẩm'
                                    : 'Lưu sản phẩm'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
