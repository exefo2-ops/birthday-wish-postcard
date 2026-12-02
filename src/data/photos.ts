export const photos = [
  { file: 'city-stroll', title: 'An afternoon stroll', alt: 'Posing beside a circular sculpture on a tree-lined street.', focus: '48% 43%' },
  { file: 'sisters', title: 'Room for everyone', alt: 'Four people sitting shoulder to shoulder by a sunny window.', focus: '50% 49%' },
  { file: 'sunshine-selfie', title: 'Sunshine smiles', alt: 'Two people smiling for a close-up under the trees.', focus: '50% 42%' },
  { file: 'wedding-dance', title: 'On the dance floor', alt: 'A couple dancing beneath blue lights and white flowers.', focus: '60% 45%' },
  { file: 'family-table', title: 'Around the table', alt: 'A family gathered behind a colorful spread of fruit and food.', focus: '50% 39%' },
  { file: 'gala-portrait', title: 'All dressed up', alt: 'A white gown against a red velvet chair and a backdrop of flowers.', focus: '50% 46%' },
  { file: 'tower', title: 'Under the tower', alt: 'A travel snapshot at the base of a tall iron tower.', focus: '55% 58%' },
  { file: 'showtime', title: 'Studio lights', alt: 'A group selfie in the bright lights of a television studio.', focus: '48% 45%' },
  { file: 'outdoor-feast', title: 'Time for a feast', alt: 'Everyone posing behind a long table set with lechon and cakes.', focus: '52% 43%' },
  { file: 'evening-out', title: 'An evening out', alt: 'Two people dressed in burgundy smiling beside a leafy arch.', focus: '55% 40%' },
  { file: 'garden-walk', title: 'In the garden', alt: 'A woman in blue standing beside a leafy garden path.', focus: '50% 45%' },
  { file: 'city-skyline', title: 'Above the city', alt: 'A portrait at a railing overlooking city towers.', focus: '50% 50%' },
  { file: 'new-car', title: 'The new car', alt: 'A group holding a ceremonial key in front of a black car.', focus: '48% 53%' },
  { file: 'evening-selfie', title: 'Ready for the evening', alt: 'Two people in white outfits smiling for a selfie.', focus: '50% 40%' },
  { file: 'pink-storefront', title: 'A little window shopping', alt: 'A plaza portrait in front of a bright pink storefront.', focus: '50% 53%' },
  { file: 'shopping-day', title: 'Red shopping bags', alt: 'Posing in a bright shop with red bags in each hand.', focus: '46% 53%' },
  { file: 'drivers-seat', title: 'Behind the wheel', alt: 'Turning to smile at the camera from the driver’s seat.', focus: '55% 43%' },
  { file: 'shop-window', title: 'Through the looking glass', alt: 'Standing beside a window display of colorful sculptures.', focus: '54% 53%' },
];

export function photoPath(file: string, small = false) {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/photos/${small ? 'thumbs/' : ''}${file}.webp`;
}
