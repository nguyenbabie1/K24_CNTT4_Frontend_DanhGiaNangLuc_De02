import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import { useToast } from '../context/ToastContext.jsx';

const SKU_REGEX = /^[A-Z]{2}-\d{5}$/;

const INITIAL_VALUES = {
  name: '',
  sku: '',
  category: '',
  price: '',
  stock: '',
  status: 'active',
};

function validateForm(values) {
  const errors = {};
  const trimmedName = values.name.trim();
  if (!trimmedName) {
    errors.name = 'Vui lòng nhập tên sản phẩm';
  } else if (trimmedName.length < 3 || trimmedName.length > 100) {
    errors.name = 'Tên sản phẩm phải từ 3 đến 100 ký tự';
  }

  if (!values.sku.trim()) {
    errors.sku = 'Vui lòng nhập SKU';
  } else if (!SKU_REGEX.test(values.sku)) {
    errors.sku = 'SKU phải đúng định dạng AB-12345 (2 chữ in hoa, dấu gạch ngang, 5 chữ số)';
  }

  if (!values.category) {
    errors.category = 'Vui lòng chọn danh mục';
  }

  const priceStr = String(values.price).trim();
  const priceNum = Number(priceStr);
  if (priceStr === '' || Number.isNaN(priceNum) || priceNum <= 0) {
    errors.price = 'Giá phải là số lớn hơn 0';
  }

  const stockStr = String(values.stock).trim();
  const stockNum = Number(stockStr);
  if (stockStr === '' || Number.isNaN(stockNum) || !Number.isInteger(stockNum) || stockNum < 0) {
    errors.stock = 'Tồn kho phải là số nguyên không âm';
  }

  return errors;
}

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    let active = true;
    api
      .get('/categories')
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setCategories(res.data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isEdit) {
      setValues(INITIAL_VALUES);
      setLoadError('');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError('');

    api
      .get(`/products/${id}`)
      .then((res) => {
        if (!active) return;
        const p = res.data;
        setValues({
          name: p.name ?? '',
          sku: p.sku ?? '',
          category: p.category ?? '',
          price: p.price !== undefined && p.price !== null ? String(p.price) : '',
          stock: p.stock !== undefined && p.stock !== null ? String(p.stock) : '',
          status: p.status ?? 'active',
        });
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 404) {
          setLoadError('Không tìm thấy sản phẩm');
        } else {
          setLoadError(err.response?.data?.message || err.message || 'Không thể tải sản phẩm');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    if (bannerError) setBannerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setBannerError('');
    submittingRef.current = true;
    setSubmitting(true);

    const payload = {
      name: values.name.trim(),
      sku: values.sku,
      category: values.category,
      price: Number(values.price),
      stock: Number(values.stock),
      status: values.status,
    };

    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        showToast('Đã cập nhật sản phẩm');
      } else {
        await api.post('/products', payload);
        showToast('Đã thêm sản phẩm');
      }
      navigate('/products');
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      if (status === 409) {
        setErrors({ sku: data?.message || 'SKU đã tồn tại' });
      } else if (status === 404) {
        setBannerError('Không tìm thấy sản phẩm');
      } else if (status === 400 && data?.field) {
        setErrors({ [data.field]: data.message });
      } else {
        setBannerError(data?.message || err.message || 'Đã có lỗi xảy ra');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h1>
        <Link to="/products" className="btn-secondary">
          Quay lại
        </Link>
      </div>

      {loading && (
        <div className="state-box" data-testid="loading">
          <p>Đang tải thông tin sản phẩm...</p>
        </div>
      )}

      {!loading && loadError && (
        <div className="state-box state-error" data-testid="error-message">
          <p>{loadError}</p>
          <Link to="/products" className="btn-secondary">
            Về danh sách
          </Link>
        </div>
      )}

      {!loading && !loadError && (
        <div className="form-card">
          {bannerError && (
            <div className="form-banner-error" role="alert">
              {bannerError}
            </div>
          )}

          <form data-testid="product-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="name">Tên sản phẩm</label>
              <input
                id="name"
                name="name"
                type="text"
                value={values.name}
                onChange={handleChange}
                placeholder="Nhập tên sản phẩm"
              />
              {errors.name && (
                <p className="form-error" data-testid="field-error-name">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sku">SKU</label>
                <input
                  id="sku"
                  name="sku"
                  type="text"
                  value={values.sku}
                  onChange={handleChange}
                  placeholder="Ví dụ: VH-00001"
                />
                {errors.sku && (
                  <p className="form-error" data-testid="field-error-sku">
                    {errors.sku}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="category">Danh mục</label>
                <select
                  id="category"
                  name="category"
                  value={values.category}
                  onChange={handleChange}
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="form-error" data-testid="field-error-category">
                    {errors.category}
                  </p>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="price">Giá (₫)</label>
                <input
                  id="price"
                  name="price"
                  type="number"
                  value={values.price}
                  onChange={handleChange}
                  placeholder="Nhập giá bán"
                />
                {errors.price && (
                  <p className="form-error" data-testid="field-error-price">
                    {errors.price}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="stock">Tồn kho</label>
                <input
                  id="stock"
                  name="stock"
                  type="number"
                  value={values.stock}
                  onChange={handleChange}
                  placeholder="Nhập số lượng tồn"
                />
                {errors.stock && (
                  <p className="form-error" data-testid="field-error-stock">
                    {errors.stock}
                  </p>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="status">Trạng thái</label>
              <select
                id="status"
                name="status"
                value={values.status}
                onChange={handleChange}
              >
                <option value="active">Đang phát hành</option>
                <option value="inactive">Ngừng phát hành</option>
              </select>
            </div>

            <div className="form-actions">
              <Link to="/products" className="btn-secondary">
                Huỷ
              </Link>
              <button
                type="submit"
                className="btn-primary"
                data-testid="submit-button"
                disabled={submitting}
              >
                {submitting ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
