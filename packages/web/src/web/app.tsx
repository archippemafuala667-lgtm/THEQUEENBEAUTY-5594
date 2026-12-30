import { Route, Switch } from "wouter";
import Index from "./pages/index";
import ParfumsPage from "./pages/parfums";
import VetementsPage from "./pages/vetements";
import MaquillagePage from "./pages/maquillage";
import BijouxPage from "./pages/bijoux";
import PatisseriePage from "./pages/patisserie";
import ProductPage from "./pages/product";
import SearchPage from "./pages/search";
import AboutPage from "./pages/about";
import CartPage from "./pages/cart";
import PaymentPage from "./pages/payment";
import AdminPage from "./pages/admin";
import LegalMentionsPage from "./pages/legal-mentions";
import LegalConfidentialitePage from "./pages/legal-confidentialite";
import LegalCgvPage from "./pages/legal-cgv";
import InscriptionPage from "./pages/inscription";
import ConnexionPage from "./pages/connexion";
import MotDePasseOubliePage from "./pages/mot-de-passe-oublie";
import ReinitialiserMotDePassePage from "./pages/reinitialiser-mot-de-passe";
import BienvenuePage from "./pages/bienvenue";
import ComptePage from "./pages/compte";
import DevenirVendeusePage from "./pages/devenir-vendeuse";
import VendeuseDashboardPage from "./pages/vendeuse-dashboard";
import VendeusesPage from "./pages/vendeuses";
import VendeuseProfilPage from "./pages/vendeuse-profil";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/" component={Index} />
        <Route path="/parfums" component={ParfumsPage} />
        <Route path="/vetements" component={VetementsPage} />
        <Route path="/maquillage" component={MaquillagePage} />
        <Route path="/bijoux" component={BijouxPage} />
        <Route path="/patisserie" component={PatisseriePage} />
        <Route path="/produit/:id" component={ProductPage} />
        <Route path="/recherche" component={SearchPage} />
        <Route path="/about" component={AboutPage} />
        <Route path="/panier" component={CartPage} />
        <Route path="/paiement-securise" component={PaymentPage} />
        <Route path="/admin" component={AdminPage} />
        <Route path="/inscription" component={InscriptionPage} />
        <Route path="/connexion" component={ConnexionPage} />
        <Route path="/mot-de-passe-oublie" component={MotDePasseOubliePage} />
        <Route path="/reinitialiser-mot-de-passe" component={ReinitialiserMotDePassePage} />
        <Route path="/bienvenue" component={BienvenuePage} />
        <Route path="/compte" component={ComptePage} />
        <Route path="/devenir-vendeuse" component={DevenirVendeusePage} />
        <Route path="/vendeuse/tableau-de-bord" component={VendeuseDashboardPage} />
        <Route path="/vendeuses" component={VendeusesPage} />
        <Route path="/vendeuse/:slug" component={VendeuseProfilPage} />
        <Route path="/legal/mentions" component={LegalMentionsPage} />
        <Route path="/legal/confidentialite" component={LegalConfidentialitePage} />
        <Route path="/legal/cgv" component={LegalCgvPage} />
      </Switch>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
