'use client';

import { useStaff } from '@/components/staff/StaffArea';

export default function NoneChosen() { return <p className="fam-card text-muted">{useStaff().t.choose}</p>; }
