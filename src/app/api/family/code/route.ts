import { route } from '@/server/http';
import { sendCode } from '@/server/familyAuth';
import { email, oneOf } from '@/server/input';

export const POST = route(async (req, input) => {
  await sendCode(email(input), oneOf(input, 'language', ['en', 'fr', 'ar']), req);
});
