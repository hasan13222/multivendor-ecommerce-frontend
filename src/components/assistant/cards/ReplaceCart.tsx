import { useId } from "react";

type TReplaceCartProps = {
  productName?: string;
  onAnswer: (replace: boolean) => void;
};

// A cart holds one shop's products. Only these buttons can replace it, never the model's words.
const ReplaceCart = ({ productName, onAnswer }: TReplaceCartProps) => {
  const titleId = useId();
  return (
    <div role="group" aria-labelledby={titleId} className="assistant-card flex flex-col gap-3 p-4">
      <p id={titleId} className="font-semibold">
        Replace your cart?
      </p>
      <p className="text-sm text-muted">
        Your cart holds products from another shop, and a cart can have one shop only.
        {productName ? ` Replacing it leaves only ${productName}.` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-moss" onClick={() => onAnswer(true)}>
          Replace cart
        </button>
        <button type="button" className="btn-ghost-stone" onClick={() => onAnswer(false)}>
          Keep my cart
        </button>
      </div>
    </div>
  );
};

export default ReplaceCart;
