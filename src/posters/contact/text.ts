import { copy } from '../../data/copy';
import { profileUrls, site } from '../../data/site';

const { contact } = copy;
const key = site.contactFormKey.trim();
const url = (part: string) => profileUrls.find((u) => u.includes(part)) ?? '';

export default {
  ...contact,
  /** With a Web3Forms key the form sends by itself, without one it opens Gmail. */
  direct: key.length > 0,
  key,
  how: key ? contact.direct : contact.mail,
  email: site.email,
  links: [
    ['GitHub', url('github'), 'Code, including everything on this site'],
    ['LinkedIn', url('linkedin'), 'The formal version'],
    ['Resume', site.resume.href, 'One page, PDF'],
  ],
};

/** Opens a new mail in Gmail, in a browser tab. */
export const gmail = (subject = '', body = '') =>
  `https://mail.google.com/mail/?${new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: site.email,
    ...(subject && { su: subject }),
    ...(body && { body }),
  })}`;
