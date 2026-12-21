import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { CustomError } from "../../types/baseQueryApi";
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from "../../redux/features/category/categoryApi";
import { Spin } from "antd";
import { content } from "../ui/Loading";
import { toast } from "sonner";
import { TCategory } from "../../types/categoryType";
import { showDefaultCategoryImage } from "../../utils/categoryImage";
import { uploadToImgbb } from "../../utils/uploadToImgbb";

type TCategoryFormProps = {
  formMode: "add" | "update";
  /** The category being edited; leave out when adding. */
  category?: TCategory;
  setCatModalOpen: (open: boolean) => void;
};

type TCategoryFormValues = {
  name: string;
  imageUrl: string;
  imageFile?: FileList;
};

const CategoryForm = ({ formMode, category, setCatModalOpen }: TCategoryFormProps) => {
  // react hook form options
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TCategoryFormValues>({
    defaultValues: { name: category?.name ?? "", imageUrl: category?.image ?? "" },
  });
  const [isUploading, setIsUploading] = useState(false);
  // Bumped to remount (and so empty) the file input when the image is removed.
  const [fileInputKey, setFileInputKey] = useState(0);
  const [filePreview, setFilePreview] = useState("");

  const [updateCategory, { isLoading, isError, error }] =
    useUpdateCategoryMutation(undefined);
  const [
    createCategory,
    { isLoading: iscreateCatL, isError: isCreateCatErr, error: catErr },
  ] = useCreateCategoryMutation(undefined);

  const imageFile = watch("imageFile")?.[0];
  const imageUrl = watch("imageUrl").trim();
  useEffect(() => {
    if (!imageFile) {
      setFilePreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setFilePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);
  const previewSrc = filePreview || imageUrl;

  const onSubmit = async (data: TCategoryFormValues) => {
    // A chosen file wins over the URL field.
    let image = data.imageUrl.trim();
    const file = data.imageFile?.[0];
    if (file) {
      setIsUploading(true);
      try {
        image = await uploadToImgbb(file);
      } catch (err) {
        toast((err as Error).message || "Image upload failed");
        return;
      } finally {
        setIsUploading(false);
      }
    }

    if (formMode === "add") {
      const result = await createCategory(image ? { name: data.name, image } : { name: data.name });
      if (result.data) {
        setCatModalOpen(false);
        toast("Category added successfully");
      }
    } else {
        if (!category) return;
        // An empty image field removes the category's image.
        const updatedCategory = await updateCategory({
          id: category.id,
          payload: { name: data.name, image: image || null },
        });
        if (updatedCategory.data){
            setCatModalOpen(false);
            toast("Category updated successfully")
        }
    }
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="category-name">Category Name</label>
          <input
            id="category-name"
            type="text"
            className="field"
            {...register("name", { required: true, validate: (v) => v.trim() !== "" })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.name && <span>This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <label className="field-label" htmlFor="category-image-file">Category Image</label>
          <input
            key={fileInputKey}
            id="category-image-file"
            type="file"
            accept="image/*"
            className="py-2"
            {...register("imageFile")}
          />
          <label htmlFor="category-image-url" className="text-sm">
            or paste an image URL
          </label>
          <input
            id="category-image-url"
            type="url"
            placeholder="https://..."
            className="field"
            {...register("imageUrl")}
          />
          {previewSrc && (
            <div className="flex items-center gap-3 mt-2">
              <img
                className="w-16 h-16 object-cover pebble-c bg-secondary"
                src={previewSrc}
                alt="Category image preview"
                onError={showDefaultCategoryImage}
              />
              <button
                type="button"
                className="text-danger underline"
                onClick={() => {
                  setValue("imageUrl", "");
                  setValue("imageFile", undefined);
                  setFileInputKey((k) => k + 1);
                }}
              >
                Remove image
              </button>
            </div>
          )}
        </div>
        {isError && (
          <p className="text-danger text-sm mt-1">
            {(error as CustomError).data?.message}
          </p>
        )}
        {isCreateCatErr && (
          <p className="text-danger text-sm mt-1">
            {(catErr as CustomError).data?.message}
          </p>
        )}
        {(isLoading || iscreateCatL || isUploading) && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        <input
          className="btn-moss"
          type="submit"
          value="Submit"
          disabled={isLoading || iscreateCatL || isUploading}
        />
      </form>
    </>
  );
};

export default CategoryForm;
