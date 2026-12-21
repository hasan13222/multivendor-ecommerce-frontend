import StripReveal from "./StripReveal";
import { ReactNode } from "react";

type TStoneFormPageProps = {
  title: string;
  children: ReactNode;
};

// Account pages: the form rests on one large stone; a small cairn of stones
// balances it on wide screens.
const StoneFormPage = ({ title, children }: TStoneFormPageProps) => (
  <div className="contact_us container mx-auto px-5 py-10 lg:py-14">
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,560px)_1fr]">
      <div className="stone surface p-7 sm:p-11">
        <StripReveal as="h1" className="page-title mb-7">{title}</StripReveal>
        {children}
      </div>
      <div aria-hidden="true" className="hidden lg:flex flex-col items-center justify-center">
        <div className="pebble-c h-24 w-36 bg-pebble shadow-[0_24px_40px_-26px_rgb(23_32_26/0.8)]" />
        <div className="pebble-a -mt-3 ml-10 h-36 w-56 bg-slate shadow-[0_24px_40px_-26px_rgb(23_32_26/0.8)]" />
        <div className="pebble-d -mt-4 -ml-6 h-44 w-80 bg-primary shadow-[0_30px_50px_-30px_rgb(23_32_26/0.8)]" />
        <div className="-mt-6 h-10 w-[26rem] rounded-[50%] bg-riverbed/10 blur-md" />
      </div>
    </div>
  </div>
);

export default StoneFormPage;
