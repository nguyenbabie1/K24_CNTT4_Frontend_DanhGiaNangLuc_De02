import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ProductTable from '../components/ProductTable.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useProductSearch from '../hooks/useProductSearch.js';

const PAGE_SIZE = 8;

function parsePageParam(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export default function ProductListPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQ = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || '';
  const urlStatus = searchParams.get('status') || '';
  const page = parsePageParam(searchParams.get('page'));

  const [searchText, setSearchText] = useState(urlQ);
  const lastCommittedQRef = useRef(urlQ);

  const [categories, setCategories] = useState([]);
  const [categoryMap, setCategoryMap] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    data: products,
    total,
    loading,
    error,
    refetch,
  } = useProductSearch({
    q: urlQ,
    category: urlCategory,
    status: urlStatus,
    page,
    limit: PAGE_SIZE,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const updateSearchParams = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(updates)) {
        if (value === '' || value === null || value === undefined) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  // Đồng bộ ô tìm kiếm khi URL thay đổi từ bên ngoài (mở thẳng URL hoặc Back/Forward).
  useEffect(() => {
    if (urlQ !== lastCommittedQRef.current) {
      setSearchText(urlQ);
      lastCommittedQRef.current = urlQ;
    }
  }, [urlQ]);

  // Debounce 500ms cho ô tìm kiếm.
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === urlQ.trim()) return undefined;

    const timer = setTimeout(() => {
      lastCommittedQRef.current = trimmed;
      updateSearchParams({ q: trimmed, page: 1 });
    }, 500);

    return () => clearTimeout(timer);
  }, [searchText, urlQ, updateSearchParams]);

  useEffect(() => {
    let active = true;
    api
      .get('/categories')
      .then((res) => {
        if (!active || !Array.isArray(res.data)) return;
        setCategories(res.data);
        const map = {};
        for (const cat of res.data) {
          map[cat.id] = cat.name;
        }
        setCategoryMap(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCategoryChange = (e) => {
    updateSearchParams({ category: e.target.value, page: 1 });
  };

  const handleStatusChange = (e) => {
    updateSearchParams({ status: e.target.value, page: 1 });
  };

  const handlePrevPage = () => {
    if (page > 1) {
      updateSearchParams({ page: page - 1 });
    }
  };

  const handleNextPage = () => {
    if (page < totalPages) {
      updateSearchParams({ page: page + 1 });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deletingProduct.id}`);
      setDeletingProduct(null);
      showToast('Đã xoá sản phẩm');
      refetch();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể xoá sản phẩm');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Sản phẩm</h1>
        <Link to="/products/new" className="btn-primary" data-testid="add-button">
          Thêm sản phẩm
        </Link>
      </div>

      <div className="filter-bar">
        <div className="filter-search">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Tìm theo tên sản phẩm hoặc SKU..."
            aria-label="Tìm kiếm sản phẩm"
            data-testid="search-input"
          />
        </div>

        <div className="filter-selects">
          <select
            value={urlCategory}
            onChange={handleCategoryChange}
            aria-label="Lọc theo danh mục"
            data-testid="category-filter"
          >
            <option value="">Tất cả</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={urlStatus}
            onChange={handleStatusChange}
            aria-label="Lọc theo trạng thái"
            data-testid="status-filter"
          >
            <option value="">Tất cả</option>
            <option value="active">Đang phát hành</option>
            <option value="inactive">Ngừng phát hành</option>
          </select>
        </div>
      </div>

      {loading && (
        <div className="state-box" data-testid="loading">
          <p>Đang tải danh sách sản phẩm...</p>
        </div>
      )}

      {!loading && error && (
        <div className="state-box state-error" data-testid="error-message">
          <p>{error}</p>
          <button
            type="button"
            className="btn-primary"
            data-testid="retry-button"
            onClick={refetch}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="state-box" data-testid="empty-state">
          <p>Không có sản phẩm nào.</p>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <ProductTable
          products={products}
          onDelete={setDeletingProduct}
          categoryMap={categoryMap}
        />
      )}

      {!loading && !error && total > 0 && (
        <div className="pagination-bar">
          <span className="pagination-info">
            Tổng {total} sản phẩm
          </span>

          <div className="pagination-controls">
            <button
              type="button"
              className="page-btn"
              data-testid="page-prev"
              onClick={handlePrevPage}
              disabled={page <= 1}
            >
              Trước
            </button>
            <span className="pagination-info" data-testid="page-current">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="page-btn"
              data-testid="page-next"
              onClick={handleNextPage}
              disabled={page >= totalPages}
            >
              Sau
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        title="Xác nhận xoá"
        message={
          deletingProduct
            ? `Bạn có chắc muốn xoá sản phẩm "${deletingProduct.name}"?`
            : ''
        }
        onCancel={() => {
          if (!deleting) setDeletingProduct(null);
        }}
        onConfirm={handleConfirmDelete}
        loading={deleting}
      />
    </div>
  );
}
