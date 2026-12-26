'use client';

import { useStaff } from '@/components/staff/StaffArea';

export default function NoneChosen() { return <p className="fam-empty">{useStaff().t.choose}</p>; }
