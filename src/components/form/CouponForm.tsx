import { useForm } from "react-hook-form";
import { CustomError } from "../../types/baseQueryApi";

import { Spin } from "antd";
import { content } from "../ui/Loading";
import { toast } from "sonner";
import { useCreateCouponMutation, useUpdateCouponMutation } from "../../redux/features/coupon/couponApi";

type TCouponFormProps = {
  formMode: string;
  couponName: string;
  couponCode: string;
  couponDiscount: number;
  couponId: string;
  setCouponModalOpen: (open: boolean) => void;
};

type TCouponFormValues = { name: string; code: string; discount: number };

const CouponForm = ({ formMode, couponName,couponCode, couponDiscount, couponId, setCouponModalOpen }: TCouponFormProps) => {
  // react hook form options
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TCouponFormValues>({defaultValues: {name: couponName, code: couponCode, discount: couponDiscount}});

  const [updateCoupon, { isLoading, isError, error }] =
    useUpdateCouponMutation(undefined);
  const [
    createCoupon,
    { isLoading: iscreateCouponL, isError: isCreateCouponErr, error: couponErr },
  ] = useCreateCouponMutation(undefined);

  // getting client contact message
  const onSubmit = async (data: TCouponFormValues) => {
    if (formMode === "add") {
      const result = await createCoupon({...data, discount: Number(data.discount)});
      if (result.data) {
        reset();
        setCouponModalOpen(false);
        toast("Coupon added successfully");
      }
    } else {
        const updatedCoupon = await updateCoupon({id: couponId, payload: {name: data.name, code: data.code, discount: Number(data.discount)}})
        if (updatedCoupon.data){
            reset();
            setCouponModalOpen(false);
            toast("Coupon updated successfully")
        } else{
            setCouponModalOpen(false);
            toast("Coupon not updated")
        }
    }
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="coupon-name">Coupon Name</label>
          <input
            id="coupon-name"
            aria-invalid={errors.name ? true : undefined}
            type="name"
            className="field"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("name", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.name && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="coupon-code">Coupon Code</label>
          <input
            id="coupon-code"
            aria-invalid={errors.code ? true : undefined}
            type="text"
            className="field"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("code", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.code && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="coupon-discount">Discount</label>
          <input
            id="coupon-discount"
            aria-invalid={errors.discount ? true : undefined}
            type="number"
            className="field"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("discount", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.discount && <span role="alert">This field is required</span>}
          </p>
        </div>
        {isError && (
          <p className="text-danger text-sm mt-1">
            {(error as CustomError).data?.message}
          </p>
        )}
        {isCreateCouponErr && (
          <p className="text-danger text-sm mt-1">
            {(couponErr as CustomError).data?.message}
          </p>
        )}
        {isLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        {iscreateCouponL && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        <input
          className="btn-moss"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default CouponForm;
