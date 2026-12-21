import { Modal, Spin } from "antd";
import { FaPlus } from "react-icons/fa6";
import { content } from "../../components/ui/Loading";
import { CustomError } from "../../types/baseQueryApi";
import ShopForm from "../../components/form/ShopForm";
import { useState } from "react";
import { useGetMyShopQuery } from "../../redux/features/shop/shopApi";

const MyShop = () => {
  const [shopModalOpen, setShopModalOpen] = useState(false);

  // my shop
  const {
    data: myshop,
    isLoading,
    isError,
    error,
  } = useGetMyShopQuery(undefined);

  return (
    <>
      <div className="container mx-auto">
        {isLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}

        {isError && <p>{(error as CustomError)?.data?.message}</p>}

        <div className="shop stone-slate flex flex-col sm:flex-row sm:items-center gap-6 p-7 sm:p-9">
          <span className="pebble-a flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden bg-shell">
            <img
              className="h-16 w-16 object-contain"
              src={myshop?.data?.logo || "/store.png"}
              alt="store"
            />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-shell">{myshop?.data?.name}</h1>
            <p className="mt-1 text-secondary">{myshop?.data?.description}</p>
            <span className="chip mt-3">
              {myshop?.data?._count?.followedShop ?? 0} following
            </span>
          </div>
        </div>
      </div>
      <div className="manage_products container mx-auto px-3 py-8">
        <div className="flex gap-2 items-center">
          {myshop?.data ? (
            <button
              onClick={() => setShopModalOpen(true)}
              className="btn-moss mb-5"
            >
              <FaPlus /> <span>Update Shop</span>
            </button>
          ) : (
            <button
              onClick={() => setShopModalOpen(true)}
              className="btn-moss mb-5"
            >
              <FaPlus /> <span>Add Shop</span>
            </button>
          )}
        </div>

        {/* shop modal */}
        <Modal
          title="Title"
          open={shopModalOpen}
          footer={null}
          onCancel={() => setShopModalOpen(false)}
        >
          <ShopForm setShopModalOpen={setShopModalOpen} />
        </Modal>

        {/* products table */}
      </div>
    </>
  );
};

export default MyShop;
