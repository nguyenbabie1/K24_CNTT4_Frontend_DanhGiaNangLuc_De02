import { Link } from 'react-router-dom';
import { categoryNames } from '../data/sample.js';
import { formatPrice } from '../utils/format.js';

export default function ProductRow({ product, onDelete, categoryMap }) {
  const categoryLabel =
    categoryMap?.[product.category] ?? categoryNames[product.category] ?? product.category;
  const isActive = product.status === 'active';

  return (
    <tr data-testid="product-row">
      <td data-label="Tên" className="cell-name">
        {product.name}
      </td>
      <td data-label="SKU">{product.sku}</td>
      <td data-label="Danh mục">{categoryLabel}</td>
      <td data-label="Giá" className="cell-price">
        {formatPrice(product.price)}
      </td>
      <td data-label="Tồn kho">
        {product.stock === 0 ? <span className="stock-out">Hết sách</span> : product.stock}
      </td>
      <td data-label="Trạng thái">
        <span
          data-testid="product-status"
          className={`status-badge ${isActive ? 'status-active' : 'status-inactive'}`}
        >
          {isActive ? 'Đang phát hành' : 'Ngừng phát hành'}
        </span>
      </td>
      <td data-label="Thao tác">
        <div className="action-group">
          <Link
            to={`/products/${product.id}/edit`}
            className="btn-action btn-edit"
            data-testid="edit-button"
          >
            Sửa
          </Link>
          <button
            type="button"
            className="btn-action btn-delete"
            data-testid="delete-button"
            onClick={() => onDelete?.(product)}
          >
            Xoá
          </button>
        </div>
      </td>
    </tr>
  );
}
