import ProductRow from './ProductRow.jsx';

export default function ProductTable({ products = [], onDelete, categoryMap }) {
  return (
    <div className="table-card">
      <table className="product-table">
        <thead>
          <tr>
            <th>Tên</th>
            <th>SKU</th>
            <th>Danh mục</th>
            <th>Giá</th>
            <th>Tồn kho</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              onDelete={onDelete}
              categoryMap={categoryMap}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
