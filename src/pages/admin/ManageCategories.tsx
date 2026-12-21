import { Button, ConfigProvider, Modal, Space, Spin } from "antd";
import { FaPlus } from "react-icons/fa6";
import { content } from "../../components/ui/Loading";
import { CustomError } from "../../types/baseQueryApi";
import { getErrorMessage } from "../../utils/getErrorMessage";
import CategoryForm from "../../components/form/CategoryForm";
import { useState } from "react";
import { useDeleteCategoryMutation, useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { toast } from "sonner";
import { TCategory } from "../../types/categoryType";
import { DEFAULT_CATEGORY_IMAGE, showDefaultCategoryImage } from "../../utils/categoryImage";
import { brandColors } from "../../constants/brandColors";

const ManageCategories = () => {
  const [catFormMode, setCatFormMode] = useState<"add" | "update">("add");
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TCategory>();

  // add product state update before query
  const showModal = () => {
    setEditingCategory(undefined);
    setCatModalOpen(true);
    setCatFormMode("add");
  };

  // close product form modal
  const handleCancel = () => {
    setCatModalOpen(false);
  };

  // get all products
  const {
    data: categories,
    isError,
    error,
    isFetching,
    isLoading,
  } = useGetCategoriesQuery();

  const [deleteCategory] = useDeleteCategoryMutation(undefined)

  async function updateCategoryHandler(category: TCategory){
    setEditingCategory(category)
    setCatFormMode("update");
    setCatModalOpen(true);
    
  }
  async function deleteCategoryHandler(id:string){
    const deletedCategory = await deleteCategory(id);
    if (deletedCategory.data){
        toast("Category deleted successfully")
    } else if (deletedCategory.error) {
        toast.error(
          getErrorMessage(deletedCategory.error, "Could not delete the category"),
          { duration: 3000, position: "top-right" }
        )
    }
  }

  return (
    <>
      <div className="container mx-auto">
        {isLoading && isFetching && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}

        {isError && <p>{(error as CustomError)?.data?.message}</p>}
      </div>
      <div className="manage_products container mx-auto px-3 pb-8">
        {/* add product button */}
        <ConfigProvider
          theme={{
            token: {
              // Seed Token
              colorPrimary: brandColors.primary,
              borderRadius: 6,
              // Alias Token
              colorBgContainer: brandColors.bgColor,
            },
          }}
        >
          <Space>
            <Button onClick={showModal} className="py-5 mb-5" type="primary">
              {" "}
              <FaPlus /> Add Categories <span>&nbsp;</span>
            </Button>
          </Space>
        </ConfigProvider>

        {/* modal */}
        <Modal
          title={catFormMode+" category"}
          open={catModalOpen}
          footer={null}
          onCancel={handleCancel}
        >
          {/* key remounts the form so it starts from the category being edited */}
          <CategoryForm
            key={`${catFormMode}-${editingCategory?.id ?? "new"}-${catModalOpen}`}
            formMode={catFormMode}
            category={editingCategory}
            setCatModalOpen={setCatModalOpen}
          />
        </Modal>

        {/* products table */}
        <div className="container mx-auto">
          {/* <h1 className="font-bold text-3xl my-5">All Categories</h1> */}
          <table className="overflow-auto border w-full">
            <thead className="">
              <tr>
                <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Image</th>
                <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Category Name</th>
                <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Action</th>
              </tr>
            </thead>
            <tbody>
              {categories?.data?.map((item: TCategory) => (
                <tr className="border-b" key={item.id}>
                  <td className="p-3">
                    <img
                      className="w-10 h-10 object-cover mx-auto"
                      loading="lazy"
                      src={item.image || DEFAULT_CATEGORY_IMAGE}
                      alt={item.name}
                      onError={showDefaultCategoryImage}
                    />
                  </td>
                  <td className="text-center p-3">{item.name}</td>
                  <td className="text-center flex justify-center p-3">
                    <button
                      onClick={() => updateCategoryHandler(item)}
                      className="bg-secondary text-txtColor px-2 py-1"
                    >
                      Update
                    </button>
                    /{" "}
                    <button
                      onClick={() => deleteCategoryHandler(item.id)}
                      className="btn-danger-stone min-h-0 px-3 py-1.5 text-sm"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default ManageCategories;
