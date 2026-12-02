// Company offices (Canada first) shown on the Contact page and in the footer.
// Names and addresses are edited in Admin → Settings → Contact.
// The India office is hidden unless "Show India office" is switched on there.
export const CANADA_COMPANY_DEFAULT = 'DNE Technology Consultants INC.';
export const CANADA_ADDRESS_DEFAULT = 'Vancouver, BC, Canada';
export const INDIA_COMPANY_DEFAULT = 'DNECO Labs Private Limited';
export const INDIA_ADDRESS_DEFAULT = 'Dehradun, Uttarakhand (INDIA) 248001';

export function getOffices(settings = {}) {
  const offices = [
    {
      key: 'canada',
      country: 'Canada',
      label: 'Office',
      company: settings.office_canada_company || CANADA_COMPANY_DEFAULT,
      address: settings.office_canada_address || CANADA_ADDRESS_DEFAULT,
    },
    {
      key: 'india',
      country: 'India',
      label: 'Registered Office',
      company: settings.office_india_company || INDIA_COMPANY_DEFAULT,
      address: settings.office_india_address || INDIA_ADDRESS_DEFAULT,
    },
  ];

  return offices.filter((o) => o.key !== 'india' || settings.office_india_visible === '1');
}
