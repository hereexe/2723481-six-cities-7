import { NewOffer } from '../../types/types';
import { CITIES, CityLocation, GOODS } from '../../const';
import OfferForm from '../../components/offer-form/offer-form';
import { useAppDispatch } from '../../hooks';
import { postOffer } from '../../store/action';

const EMPTY_OFFER: NewOffer = {
  title: '',
  description: '',
  city: { name: CITIES[0], location: CityLocation[CITIES[0]] },
  previewImage: '',
  images: [],
  isPremium: false,
  type: 'apartment',
  bedrooms: 1,
  maxAdults: 1,
  price: 100,
  goods: [GOODS[0]],
  location: CityLocation[CITIES[0]],
};

const AddOffer = (): JSX.Element | null => {
  const dispatch = useAppDispatch();

  const handleFormSubmit = (offerData: NewOffer) => {
    dispatch(postOffer(offerData));
  };

  return (
    <main className="page__main">
      <div className="container">
        <section>
          <h1>Add new offer</h1>
          <OfferForm offer={EMPTY_OFFER} onSubmit={handleFormSubmit} />
        </section>
      </div>
    </main>
  );
};

export default AddOffer;
