import { buildSampleFields, SAMPLE_PAGE_COUNT } from './sampleForm';
import { mockSignature } from './utils';

const DAY = 86400000;

const PEOPLE = [
  ['Aarav Sharma', 'Engineering', 'Full-time', 'Male'],
  ['Priya Nair', 'Finance', 'Full-time', 'Female'],
  ['Rohan Iyer', 'Engineering', 'Contract', 'Male'],
  ['Sneha Reddy', 'Human Resources', 'Full-time', 'Female'],
  ['Karthik Subramanian', 'QA & Testing', 'Full-time', 'Male'],
  ['Emily Carter', 'Sales', 'Part-time', 'Female'],
  ['Mohammed Al-Farsi', 'Cloud & DevOps', 'Full-time', 'Male'],
  ['Divya Menon', 'Data & AI', 'Intern', 'Female'],
  ['James Whitfield', 'Engineering', 'Full-time', 'Male'],
  ['Ananya Krishnan', 'Marketing', 'Full-time', 'Female'],
  ['Vikram Rao', 'Cloud & DevOps', 'Contract', 'Male'],
  ['Fatima Khan', 'Finance', 'Full-time', 'Female'],
  ['Arjun Pillai', 'QA & Testing', 'Intern', 'Male'],
  ['Sophie Turner', 'Human Resources', 'Part-time', 'Female'],
  ['Rahul Verma', 'Data & AI', 'Full-time', 'Male'],
  ['Meera Joshi', 'Engineering', 'Full-time', 'Female'],
  ['Daniel Okafor', 'Sales', 'Full-time', 'Male'],
  ['Lakshmi Venkat', 'Data & AI', 'Contract', 'Female'],
  ['Siddharth Bose', 'Engineering', 'Full-time', 'Prefer not to say'],
  ['Hannah Lee', 'Marketing', 'Part-time', 'Female'],
  ['Nikhil Gupta', 'Cloud & DevOps', 'Full-time', 'Male'],
  ['Aisha Rahman', 'QA & Testing', 'Full-time', 'Female'],
  ['Thomas Müller', 'Engineering', 'Contract', 'Male'],
  ['Kavya Srinivasan', 'Human Resources', 'Intern', 'Female'],
  ['Omar Haddad', 'Finance', 'Full-time', 'Male'],
];

const MANAGERS = ['Ravi Shankar', 'Claire Dawson', 'Suresh Kumar', 'Nadia Hussain'];
const EQUIPMENT = [['Laptop', 'Access card'], ['Laptop', 'Mobile phone', 'Access card'], ['Laptop'], ['Laptop', 'Access card', 'Parking permit']];
const CITIES = ['Chennai, Tamil Nadu 600042', 'Bengaluru, Karnataka 560001', 'London EC2A 4NE', 'Dubai, UAE', 'Austin, TX 78701'];
const REL = ['Spouse', 'Parent', 'Sibling', 'Friend'];

const iso = (ts) => new Date(ts).toISOString().slice(0, 10);

function buildResponse(i, version, submittedAt, fields) {
  const [name, dept, type, gender] = PEOPLE[i];
  const first = name.split(' ')[0].toLowerCase();
  const last = name.split(' ').slice(-1)[0].toLowerCase().replace(/[^a-z]/g, '');
  const v = {
    f_name: name,
    f_empid: `MK${String(2400 + i * 7)}`,
    f_dob: iso(Date.UTC(1988 + (i % 12), i % 12, 3 + i)),
    f_email: `${first}.${last}@example.com`,
    f_phone: `+91 98${String(40000000 + i * 131071).slice(0, 8)}`,
    f_gender: gender,
    f_address: `${12 + i} ${['Park Street', 'Lake View Road', 'Station Lane', 'Hill Crescent'][i % 4]}\n${CITIES[i % CITIES.length]}`,
    f_dept: dept,
    f_start: iso(submittedAt + (7 + (i % 3) * 7) * DAY),
    f_emptype: type,
    f_manager: MANAGERS[i % MANAGERS.length],
    f_contacts: [
      [`${['Lata', 'Ramesh', 'Anita', 'John'][i % 4]} ${name.split(' ').slice(-1)[0]}`, REL[i % 4], `+91 99${String(10000000 + i * 99991).slice(0, 8)}`],
      i % 3 === 0 ? [`${['Kiran', 'Maya', 'Paul'][i % 3]} ${['Das', 'Shah', 'Smith'][i % 3]}`, 'Friend', `+91 97${String(20000000 + i * 7777).slice(0, 8)}`] : ['', '', ''],
      ['', '', ''],
      ['', '', ''],
    ],
    f_equipment: EQUIPMENT[i % EQUIPMENT.length],
    f_notes: i % 4 === 0 ? 'Prefers a standing desk. Vegetarian meals for induction day.' : '',
    f_declare: ['I confirm the information provided is accurate and complete'],
    f_signature: mockSignature(name),
    f_signdate: iso(submittedAt),
  };
  // Only keep values for fields that existed in this version.
  const values = {};
  fields.forEach((f) => {
    if (f.type !== 'static' && v[f.id] !== undefined) values[f.id] = v[f.id];
  });
  return {
    id: `rsp_${String(i + 1).padStart(3, '0')}`,
    ref: `FS-${String(10231 + i * 17)}`,
    formId: 'frm_onboarding',
    version,
    submittedAt,
    values,
  };
}

export function buildSeed() {
  const now = Date.now();
  const v2Fields = buildSampleFields();
  // Version 1 did not yet have "Reporting manager" or "Additional notes".
  const v1Fields = v2Fields.filter((f) => f.id !== 'f_manager' && f.id !== 'f_notes');
  const v1Date = now - 62 * DAY;
  const v2Date = now - 24 * DAY;

  const responses = PEOPLE.map((_, i) => {
    const isV1 = i < 14;
    const submittedAt = isV1
      ? v1Date + (2 + i * 2.6) * DAY + i * 3600000
      : v2Date + (1 + (i - 14) * 2) * DAY + i * 2400000;
    return buildResponse(i, isV1 ? 1 : 2, Math.round(submittedAt), isV1 ? v1Fields : v2Fields);
  });

  const forms = [
    {
      id: 'frm_onboarding',
      name: 'Employee Onboarding Form',
      status: 'Shared',
      pages: SAMPLE_PAGE_COUNT,
      createdAt: v1Date - 2 * DAY,
      updatedAt: now - 3 * DAY,
      reviewed: true,
      fields: v2Fields,
      versions: [
        { version: 1, createdAt: v1Date, fields: v1Fields },
        { version: 2, createdAt: v2Date, fields: v2Fields },
      ],
      shareId: 'emp-onboarding-7k2p',
      linkEnabled: true,
    },
    {
      id: 'frm_contractor',
      name: 'Contractor Onboarding Form',
      status: 'Ready',
      pages: SAMPLE_PAGE_COUNT,
      createdAt: now - 9 * DAY,
      updatedAt: now - 1 * DAY,
      reviewed: true,
      fields: buildSampleFields(),
      versions: [{ version: 1, createdAt: now - 1 * DAY, fields: buildSampleFields() }],
      shareId: 'contractor-onb-3qx8',
      linkEnabled: false,
    },
    {
      id: 'frm_intern',
      name: 'Intern Onboarding Form',
      status: 'Draft',
      pages: SAMPLE_PAGE_COUNT,
      createdAt: now - 2 * DAY,
      updatedAt: now - 5 * 3600000,
      reviewed: true,
      fields: buildSampleFields(),
      versions: [],
      shareId: 'intern-onb-9fd1',
      linkEnabled: false,
    },
    {
      id: 'frm_onboarding_2025',
      name: 'Employee Onboarding Form (2025 edition)',
      status: 'Disabled',
      pages: SAMPLE_PAGE_COUNT,
      createdAt: now - 320 * DAY,
      updatedAt: now - 70 * DAY,
      reviewed: true,
      fields: v1Fields,
      versions: [{ version: 1, createdAt: now - 320 * DAY, fields: v1Fields }],
      shareId: 'emp-onboarding-2025',
      linkEnabled: false,
    },
  ];

  return {
    user: {
      name: 'Demo User',
      email: 'demo@formscan.app',
      organisation: 'Acme Industries Pvt Ltd',
      // POC only: mock password held in browser storage — never do this in production.
      password: 'Demo@1234',
    },
    session: null,
    forms,
    responses,
  };
}
