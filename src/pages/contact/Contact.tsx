import { IoMdLocate } from "react-icons/io";
import ContactForm from "../../components/form/ContactForm";
import { CiMail } from "react-icons/ci";
import { MdOutlinePhoneInTalk } from "react-icons/md";

const details = [
  { Icon: IoMdLocate, text: "15/2C, Heritage Home, East London, England", shape: "pebble-a" },
  { Icon: CiMail, text: "demo@mail.com", shape: "pebble-c" },
  { Icon: MdOutlinePhoneInTalk, text: "019524855455", shape: "pebble-d" },
];

const Contact = () => {
  return (
    <>
      <div className="contact_us container mx-auto px-5 py-10 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.25fr] items-start">
          <div className="contact_left stone-slate surface p-7 sm:p-11 lg:mt-16">
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-shell mb-8">Contact Us</h1>
            <ul className="flex flex-col gap-5">
              {details.map(({ Icon, text, shape }) => (
                <li key={text} className="flex items-center gap-4 text-shell">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center bg-shell/15 text-accentColor ${shape}`}>
                    <Icon aria-hidden="true" className="text-xl" />
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="contact_right stone p-7 sm:p-11">
            <h2 className="section-title mb-6">Send Us Your Message</h2>
            <ContactForm />
          </div>
        </div>
      </div>
    </>
  );
};

export default Contact;
