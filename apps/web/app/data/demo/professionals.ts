export interface SampleProfessional {
  id: string;
  name: string;
  initials: string;
  profession: 'trainer' | 'dietitian';
  specialty: string;
  experience: string;
  format: 'Online' | 'In person' | 'Online & in person';
  samplePriceMinor: number | null;
  description: string;
}
export const sampleProfessionals: SampleProfessional[] = [
  {
    id: 'sample-arjun',
    name: 'Arjun — sample profile',
    initials: 'AR',
    profession: 'trainer',
    specialty: 'Strength foundations',
    experience: 'Sample: 5 years',
    format: 'Online & in person',
    samplePriceMinor: 80000,
    description:
      'A fictional profile illustrating how strength coaching services could be presented. No credentials have been submitted or verified.',
  },
  {
    id: 'sample-meera',
    name: 'Meera — sample profile',
    initials: 'ME',
    profession: 'trainer',
    specialty: 'Beginner fitness',
    experience: 'Sample: 4 years',
    format: 'Online',
    samplePriceMinor: null,
    description:
      'An example beginner coaching profile. This person and service are synthetic; consultation requests are unavailable.',
  },
  {
    id: 'sample-kabir',
    name: 'Kabir — sample profile',
    initials: 'KA',
    profession: 'trainer',
    specialty: 'Endurance',
    experience: 'Sample: 6 years',
    format: 'In person',
    samplePriceMinor: 100000,
    description:
      'An example endurance coach service layout, without real qualifications, availability or verified pricing.',
  },
  {
    id: 'sample-nila',
    name: 'Nila — sample profile',
    initials: 'NI',
    profession: 'dietitian',
    specialty: 'Indian food preferences',
    experience: 'Experience not provided',
    format: 'Online',
    samplePriceMinor: 120000,
    description:
      'A fictional dietitian directory layout. No medical credentials or reviewed qualifications are claimed. No nutrition advice or appointments are provided.',
  },
  {
    id: 'sample-dev',
    name: 'Dev — sample profile',
    initials: 'DE',
    profession: 'dietitian',
    specialty: 'Everyday nutrition',
    experience: 'Experience not provided',
    format: 'Online & in person',
    samplePriceMinor: null,
    description:
      'An illustrative profile showing the structure for future qualified nutrition services. Verification and professional review are not implemented.',
  },
];
