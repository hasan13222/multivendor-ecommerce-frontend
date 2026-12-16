import { Button, Modal } from "antd";
import { FormEvent, useState } from "react";
import { FaRegStar, FaStar } from "react-icons/fa";
import Rating from "react-rating";
import { useAddReviewMutation } from "../../redux/features/review/reviewApi";
import { toast } from "sonner";
import { TOrderRow } from "../../types/models";
import { useChangeOrderStatusMutation } from "../../redux/features/order/orderApi";

const Review = ({ orderItem }: { orderItem: TOrderRow }) => {
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(0);

  const [cancelOrder] = useChangeOrderStatusMutation();
  const [addReview] = useAddReviewMutation();

  async function addReviewHandler(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reviewInput = e.currentTarget.elements.namedItem("review") as HTMLInputElement;
    const newReview = {
      rating,
      description: reviewInput.value,
      orderId: orderItem.id,
      productId: orderItem.productId,
    };

    const review = await addReview(newReview);
    if (review.data) {
      setReviewModalOpen(false);
      toast("review added successfully");
    } else {
      setReviewModalOpen(false);
      toast("already given review");
    }
  }

  async function cancelOrderHandler(){
    const cancel = await cancelOrder({id: orderItem.id, body: {status: "Cancelled"}});
    if(cancel.data){
      toast("Order cancelled successfully")
    }
  } 
  return (
    <>
      {orderItem?.status === "Processing" && <Button onClick={() => cancelOrderHandler()}>Cancel</Button>}
      {orderItem?.status === "Delivered" && <Button onClick={() => setReviewModalOpen(true)}>Review</Button>}
      <Modal
        title="Add Review"
        open={reviewModalOpen}
        onCancel={() => setReviewModalOpen(false)}
        footer={null}
      >
        <form className="flex flex-col gap-2" onSubmit={addReviewHandler}>
          <div className="stars pt-[1px] pr-1 App">
            <Rating
              placeholderRating={0}
              emptySymbol={<FaRegStar className="text-primary" />}
              placeholderSymbol={<FaStar className="text-primary" />}
              fullSymbol={<FaStar className="text-primary" />}
              onChange={(value) => setRating(value)}
            />
          </div>
          <div>
            <input
              className="border rounded-sm px-2 py-2"
              type="text"
              name="review"
              placeholder="Write honest review"
              id=""
            />
          </div>
          <div>
            <input
              className="bg-primary px-3 py-1 rounded-md cursor-pointer"
              type="submit"
              value="Add Review"
            />
          </div>
        </form>
      </Modal>
    </>
  );
};

export default Review;
