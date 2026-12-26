import { route } from '@/server/http';
import { entrance } from '@/server/admin/auth';

/** Which screen to show: Google, set up the authenticator, its code, or the dashboard. */
export const GET = route((req) => entrance(req));
