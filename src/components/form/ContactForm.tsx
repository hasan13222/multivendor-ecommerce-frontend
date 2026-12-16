import { useForm } from "react-hook-form";

type TContactValues = { name: string; email: string; message: string };
import { useCreateContactMutation } from "../../redux/features/contact/contactApi";
import { toast } from "sonner";

const ContactForm = () => {

  const [addContact] = useCreateContactMutation(undefined)
  // react hook form options
  const {
    reset,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TContactValues>();

  // getting client contact message
  const onSubmit = async (data: TContactValues) => {
    const addedContact = await addContact(data);
    if (addedContact.data){
      toast("Your Message has been sent successfully");
      reset();
    }
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label htmlFor="contact-name">Name</label>
          <input
            id="contact-name"
            aria-invalid={errors.name ? true : undefined}
            className="py-2 border rounded-md px-2"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("name", { required: true })}
          />
          <p className="text-danger">
            {errors.name && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="contact-email">Email</label>
          <input
            id="contact-email"
            aria-invalid={errors.email ? true : undefined}
            className="py-2 border rounded-md px-2"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("email", { required: true })}
          />
          <p className="text-danger">
            {errors.email && <span role="alert">This field is required</span>}
          </p>
        </div>

        <div className="flex flex-col">
          <label htmlFor="contact-message">Message</label>
          <textarea
            id="contact-message"
            aria-invalid={errors.message ? true : undefined}
            className="py-2 border rounded-md px-2"
            {...register("message", { required: true })}
          ></textarea>
          <p className="text-danger">
            {errors.message && <span role="alert">This field is required</span>}
          </p>
        </div>

        <input
          className="btn bg-primary text-white hover:bg-black"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default ContactForm;
