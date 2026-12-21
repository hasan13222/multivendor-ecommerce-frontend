import { useForm } from "react-hook-form";
import {
  useCreateShopMutation,
  useGetMyShopQuery,
  useUpdateShopMutation,
} from "../../redux/features/shop/shopApi";
import { toast } from "sonner";
import { useRef } from "react";
import { uploadToImgbb } from "../../utils/uploadToImgbb";

const ShopForm = ({ setShopModalOpen }: { setShopModalOpen: (open: boolean) => void }) => {
  const { data: myshop } = useGetMyShopQuery(undefined);
  type TShopFormValues = {
    name: string;
    description?: string;
    logo?: string;
  };
  // react hook form options
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TShopFormValues>({
    defaultValues: {
      name: myshop?.data?.name,
      description: myshop?.data?.description ?? undefined,
    },
  });

  const [createShop] = useCreateShopMutation(undefined);
  const [updateShop] = useUpdateShopMutation(undefined);

  const shopLogoRef = useRef<HTMLInputElement>(null);

  // getting client contact message
  const onSubmit = async (data: TShopFormValues) => {
    // Upload a new logo if one was chosen. If the upload fails, save the rest anyway.
    const logoFile = shopLogoRef.current?.files?.[0];
    let payload: TShopFormValues = data;
    if (logoFile) {
      try {
        payload = { ...data, logo: await uploadToImgbb(logoFile) };
      } catch (err) {
        toast.warning(`${(err as Error).message}. Saving without the new logo.`);
      }
    }

    if (myshop?.data) {
      const updatedShop = await updateShop({ shopId: myshop?.data?.id, payload });
      toast(updatedShop.data ? "shop updated successfully" : "shop update failed");
    } else {
      const createdShop = await createShop(payload);
      toast(createdShop.data ? "shop created successfully" : "shop create failed");
    }

    setShopModalOpen(false);
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="shop-name">Name</label>
          <input
            id="shop-name"
            aria-invalid={errors.name ? true : undefined}
            className="field"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("name", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.name && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="shop-description">Description</label>
          <textarea
            id="shop-description"
            className="field"
            {...register("description", { required: false })}
          ></textarea>
        </div>

        <div className="flex flex-col">
          <label className="field-label" htmlFor="shop-logo">Shop Logo</label>
          <input id="shop-logo" ref={shopLogoRef} type="file" accept="image/*" />
        </div>

        <input
          className="btn-moss"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default ShopForm;
