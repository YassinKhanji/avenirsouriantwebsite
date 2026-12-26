import { route } from '@/server/http';
import { requireFamily } from '@/server/familyAuth';
import { familyView } from '@/server/familyView';

export const GET = route(async (req) => {
  const account = await requireFamily(req);
  return { account, ...(await familyView(account.id)) };
});
