const passesLuhn = (digits: string) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
};

// True if the text has a 13-19 digit number, spaced, dashed or plain, that passes the
// Luhn check. The server has the same check.
export const containsCardNumber = (text: string) =>
  (text.match(/\d(?:[ -]?\d)*/g) ?? []).some((match) => {
    const digits = match.replace(/\D/g, "");
    return digits.length >= 13 && digits.length <= 19 && passesLuhn(digits);
  });
