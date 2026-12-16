import {  Spin } from "antd";
import { Fragment } from "react";
import { useGetProductsQuery } from "../../../redux/features/product/productApi";
import { content } from "../../ui/Loading";
import { TProduct } from "../../../types/productType";
import Product from "../../ui/Product";

const RelatedProducts = ({ category }:{category:string}) => {
  const { data, isError, isLoading } =
    useGetProductsQuery({
      limit: 8,
      category,
    });

  const products = data?.data ?? [];

  // a secondary section: leave it out on error or when there is nothing related
  if (!isLoading && (isError || products.length === 0)) return null;

  return (
    <>
      <section className="products container mx-auto px-3 py-8">
        <h2 className="font-bold text-3xl mb-5">Related Products</h2>

        {isLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        <div className="featured_products grid lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-7">
          {products.map((product: TProduct) => (
            <Fragment key={product.id}>
              <Product item={product} />
            </Fragment>
          ))}
        </div>
      </section>
    </>
  );
};

export default RelatedProducts;
