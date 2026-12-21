import { useForm, SubmitHandler } from "react-hook-form";
import { useEffect, useMemo, useRef, useState } from "react";
import { skipToken } from "@reduxjs/toolkit/query/react";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  setLoading,
  setmodalOpen,
} from "../../redux/features/product/productSlice";
import {
  useAddProductMutation,
  useGetSingleProductQuery,
  useUpdateProductMutation,
} from "../../redux/features/product/productApi";
import { toast } from "sonner";
import { CustomError } from "../../types/baseQueryApi";
import { uploadToImgbb } from "../../utils/uploadToImgbb";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { TCategory } from "../../types/categoryType";

import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

// Number inputs start empty, so they hold "" until the user types a value.
type TProductFormValues = {
  name: string;
  code: string;
  categoryId: string;
  description: string;
  stock: number | "";
  price: number | "";
  discount: number | "";
};

export default function ProductForm({ shopId }: { shopId?: string }) {
  const [value, setValue] = useState('');

  // redux product state
  const { formMode, productId } = useAppSelector((state) => state.product);


  // single product fetch (productId is "" in add mode, which would fetch GET /product/)
  const { data } = useGetSingleProductQuery(productId || skipToken);

  // get categories
  const { data: categories } = useGetCategoriesQuery(undefined);

  // add product query
  const [addProduct] = useAddProductMutation();

  // update product query
  const [updateProduct] = useUpdateProductMutation();

  // redux dispatch
  const dispatch = useAppDispatch();

  // populate product data when update
  const name = data?.data?.name || "";
  const code = data?.data?.code || "";
  const description = data?.data?.description || "";
  const categoryId = data?.data?.category?.id || "";
  const stock = data?.data?.stock ?? "";
  const price = data?.data?.price ?? "";
  const discount = data?.data?.discount ?? "";

  // usememo to toggle form data when updating and adding product
  const defaultValues = useMemo((): Partial<TProductFormValues> | undefined => {
    if (formMode === "add") {
      return {};
    } else if (formMode === "update") {
      return { name, code, description, price, discount, categoryId, stock };
    }
  }, [name, code, description, price, discount, categoryId, stock, formMode]);

  // react hook form options
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<TProductFormValues>({ defaultValues });

  const productImgRef = useRef<HTMLInputElement>(null);

  const onSubmit: SubmitHandler<TProductFormValues> = async (data) => {
    // loading true until add or update product finished
    dispatch(setLoading(true));

    const fields = {
      name: data.name,
      code: data.code,
      categoryId: data.categoryId,
      description: data.description,
      stock: Number(data.stock),
      price: Number(data.price),
      discount: Number(data.discount),
      long_description: value,
    };
    let images: string[] = [];

    if (productImgRef?.current?.files instanceof FileList) {
      const imageAttachmentFiles = Array.from(productImgRef?.current?.files);

      // Upload every chosen image in parallel
      const uploadPromises = imageAttachmentFiles.map(uploadToImgbb);

      // Wait for all uploads to complete; on failure stop instead of leaving the spinner running
      try {
        images = await Promise.all(uploadPromises);
      } catch (err) {
        dispatch(setLoading(false));
        toast.error((err as Error).message || "Image upload failed", {
          duration: 3000,
          position: "top-right",
        });
        return;
      }
    }

    let res;

    // toggle add and update
    if (formMode === "add") {
      if (!shopId) {
        dispatch(setLoading(false));
        toast.error("Please add shop first", { duration: 3000, position: "top-right" });
        return;
      }
      res = await addProduct({ ...fields, images, shopId });
    }

    if (formMode === "update") {
      // Keep the current images unless new ones were uploaded. shopId is not sent: a product can't change shop.
      res = await updateProduct({
        productId,
        data: { ...fields, ...(images.length > 0 && { images }) },
      });
    }

    // success message after add or update
    if (res?.data?.success) {
      reset();
      dispatch(setLoading(false));
      dispatch(setmodalOpen(false));
      toast.success(res?.data?.message, {
        duration: 2000,
        position: "top-right",
      });
    } else{
      dispatch(setLoading(false));
      dispatch(setmodalOpen(false));
      // Read the error from this call's result: the hook's isError/error are from the previous render.
      if (res?.error) {
        toast.error((res.error as CustomError).data?.message ?? "Something went wrong", {
          duration: 3000,
          position: "top-right",
        });
      }
    }
  };

  // reset form data when form works as add product form
  useEffect(() => {
    setValue(data?.data?.long_description ?? "");
    reset(defaultValues);
    if (formMode === "add") {
      reset({});
      setValue("")
    }
  }, [data?.data?.long_description, reset, defaultValues, formMode]);

  return (
    // product add and update form
    <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-name">Product Name</label>
        <input
          id="product-name"
          aria-invalid={errors.name ? true : undefined}
          className="field"
          {...register("name", { required: formMode === "add" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.name && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-code">code</label>
        <input
          id="product-code"
          aria-invalid={errors.code ? true : undefined}
          className="field"
          {...register("code", { required: formMode === "add" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.code && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-categoryId">Category</label>
        <select
          id="product-categoryId"
          aria-invalid={errors.categoryId ? true : undefined}
          className="field"
          
          {...register("categoryId", { required: formMode === "add" })}
        >
          <option value="0" disabled>Select Category</option>
          {categories?.data.map((category: TCategory) => (
            <option value={category.id} key={category.name}>
              {category.name}
            </option>
          ))}
        </select>
        <p className="text-danger text-sm mt-1">
          {errors.categoryId && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-description">Short Descritption</label>
        <input
          id="product-description"
          aria-invalid={errors.description ? true : undefined}
          className="field"
          {...register("description", { required: formMode === "add" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.description && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <p id="product-long-description">Description, Features & Specifications</p>
        <ReactQuill theme="snow" value={value} onChange={setValue} />
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-stock">Stock Quantity</label>
        <input
          id="product-stock"
          aria-invalid={errors.stock ? true : undefined}
          type="number"
          className="field"
          {...register("stock", { required: formMode === "add" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.stock && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-price">Price</label>
        <input
          id="product-price"
          aria-invalid={errors.price ? true : undefined}
          type="number"
          className="field"
          {...register("price", { required: formMode === "add" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.price && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-discount">discount</label>
        <input
          id="product-discount"
          aria-invalid={errors.discount ? true : undefined}
          type="number"
          className="field"
          {...register("discount", { required: formMode === "add" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.discount && <span role="alert">This field is required</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="product-images">Images</label>
        <input id="product-images" multiple ref={productImgRef} type="file" accept="image/*" />
      </div>

      <input
        className="btn-moss"
        type="submit"
        value={formMode === "add" ? "Add Product" : "Update Product"}
      />
    </form>
  );
}
