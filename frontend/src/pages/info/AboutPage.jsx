import { Link } from 'react-router-dom';
import useStoreConfig from '../../store/useStoreConfig';
import { useDocumentTitle } from '../../utils/helpers';

const AboutPage = () => {
  const { settings } = useStoreConfig();
  useDocumentTitle(`Our Story — ${settings.storeName || 'Kanso Studio'}`);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
          Our Philosophy
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink leading-tight">
          Fewer Things, Made With Intention
        </h1>
        <p className="text-lg text-muted leading-relaxed">
          {settings.storeName || 'Kanso Studio'} was founded on a straightforward premise: the objects
          we reach for every morning — a coffee mug, an overshirt, a workspace shelf — quietly
          shape how our days feel.
        </p>
      </div>

      <div className="aspect-[16/9] rounded-3xl overflow-hidden border border-sand shadow-card bg-linen">
        <img
          src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1500&q=80"
          alt="Studio craft workshop"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: 'Honest Materials',
            body: 'We partner directly with independent ceramicists, organic linen mills, and vegetable-tanned leather workshops, avoiding synthetic fillers.',
          },
          {
            title: 'Small-Batch Production',
            body: 'Every drop is produced in measured quantities to eliminate deadstock waste while preserving tactile quality control.',
          },
          {
            title: 'Built to Age Well',
            body: 'Raw brass, full-grain hide, and mineral stoneware develop character with years of real use rather than wearing out.',
          },
        ].map((card) => (
          <div key={card.title} className="p-6 rounded-2xl bg-white border border-sand space-y-2">
            <h2 className="font-serif text-xl font-medium text-ink">{card.title}</h2>
            <p className="text-sm text-muted leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>

      <div className="p-8 rounded-3xl bg-linen border border-sand flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-2xl font-medium text-ink">
            Ready to explore the collection?
          </h3>
          <p className="text-sm text-muted mt-1">
            Discover small-batch ceramics, apparel, desk objects, and home botanicals.
          </p>
        </div>
        <Link
          to="/shop"
          className="px-7 py-3 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors shrink-0"
        >
          Shop Collection
        </Link>
      </div>
    </div>
  );
};

export default AboutPage;
