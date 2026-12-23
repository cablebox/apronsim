// Metres. Dimensions from the MA, ALPHA 1 and FAST sheets in public/review.html.
// Hitch projections on the pushback and folded cart are visual estimates.
export const equipment = {
  tug: {
    body: 2.87,
    length: 3.2,
    width: 1.397,
    wheelbase: 1.499,
    height: 1.613,
  },
  pushback: {
    body: 4.862,
    length: 5.202,
    width: 2.184,
    wheelbase: 2.337,
    height: 2.094, // includes roof beacons
  },
  cart: {
    body: 3.023,
    length: 3.303,
    width: 1.524,
    wheelbase: 2.057,
    height: 1.595, // includes raised drawbar
  },
  cone: { length: 0.42, width: 0.42, height: 0.6685 },
};
