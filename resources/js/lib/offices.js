// Company offices (Canada first) shown on the Contact page and in the footer.
// Names and addresses are edited in Admin → Settings → Contact.
export const INDIA_ADDRESS_DEFAULT = '2nd Floor, 44A IT Park, Sahastradhara Road, Dehradun, Uttarakhand 248001';

export function getOffices(settings = {}) {
  return [
    {
      key: 'canada',
      country: 'Canada',
      label: 'Office',
      company: settings.office_canada_company || '',
      address: settings.office_canada_address || '',
    },
    {
      key: 'india',
      country: 'India',
      label: 'Registered Office',
      company: settings.office_india_company || '',
      address: settings.office_india_address || INDIA_ADDRESS_DEFAULT,
    },
  ];
}
