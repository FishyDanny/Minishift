import Container from '../components/Container';

export default function Problem() {
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Rostering shouldn't be a compliance gamble
          </h2>
          <p className="mt-6 text-lg leading-8 text-gray-600">
            Every week, AU small-business owners spend hours building rosters in
            spreadsheets — then cross their fingers that they haven't breached
            the 10-hour rest rule, the 12-hour daily cap, or the 152-hour
            monthly limit. One mistake can mean a Fair Work claim.
          </p>
          <p className="mt-4 text-lg leading-8 text-gray-600">
            Minishift's auto-scheduler builds compliant rosters in seconds. Your
            team trades shifts through the app instead of a group chat. And when
            you're ready to grow, HR onboarding and policy management are built
            in.
          </p>
        </div>
      </Container>
    </section>
  );
}
