import React, { useEffect, useState } from "react";
import BlurText from "./BlurText.jsx";

let scrollAnimationFrame = 0;
let flyingArrow = null;
let launchingButton = null;

function cancelScrollAnimation() {
  if (scrollAnimationFrame) {
    window.cancelAnimationFrame(scrollAnimationFrame);
    scrollAnimationFrame = 0;
  }

  flyingArrow?.remove();
  flyingArrow = null;
  launchingButton?.classList.remove("button--launching");
  launchingButton = null;
}

function animateScrollTo(destination) {
  cancelScrollAnimation();

  const startY = window.scrollY;
  const scrollPadding = Number.parseFloat(
    window.getComputedStyle(document.documentElement).scrollPaddingTop,
  ) || 0;
  const targetY = Math.max(
    0,
    destination.getBoundingClientRect().top + startY - scrollPadding,
  );
  const distance = targetY - startY;

  if (Math.abs(distance) < 1) {
    return;
  }

  const startTime = window.performance.now();
  const duration = 700;

  const updateScroll = (currentTime) => {
    const progress = Math.min((currentTime - startTime) / duration, 1);
    const easedProgress =
      progress < 0.5
        ? 4 * progress ** 3
        : 1 - ((-2 * progress + 2) ** 3) / 2;

    window.scrollTo({
      top: startY + distance * easedProgress,
      behavior: "instant",
    });

    if (progress < 1) {
      scrollAnimationFrame = window.requestAnimationFrame(updateScroll);
    } else {
      scrollAnimationFrame = 0;
    }
  };

  scrollAnimationFrame = window.requestAnimationFrame(updateScroll);
}

function animateCtaToDestination(button, destination) {
  cancelScrollAnimation();

  const arrow = button.querySelector(".button__arrow");
  const label = button.querySelector(".button__label");

  if (!arrow || !label) {
    animateScrollTo(destination);
    return;
  }

  const buttonRect = button.getBoundingClientRect();
  const arrowRect = arrow.getBoundingClientRect();
  const destinationRect = destination.getBoundingClientRect();
  const startScrollY = window.scrollY;
  const scrollPadding = Number.parseFloat(
    window.getComputedStyle(document.documentElement).scrollPaddingTop,
  ) || 0;
  const startX = arrowRect.left + arrowRect.width / 2;
  const startY = arrowRect.top + arrowRect.height / 2 + startScrollY;
  const centerX = buttonRect.left + buttonRect.width / 2;
  const centerY = buttonRect.top + buttonRect.height / 2 + startScrollY;
  const endX = destinationRect.left + destinationRect.width / 2;
  const endY = destinationRect.top + startScrollY + 24;
  const targetScrollY = Math.max(
    0,
    destinationRect.top + startScrollY - scrollPadding,
  );
  const scrollDistance = targetScrollY - startScrollY;
  const startTime = window.performance.now();
  const duration = 1000;
  const centerDuration = 0.2;

  launchingButton = button;
  button.classList.add("button--launching");
  flyingArrow = arrow.cloneNode(true);
  flyingArrow.classList.add("button__arrow-flight");
  flyingArrow.setAttribute("aria-hidden", "true");
  flyingArrow.style.left = `${startX}px`;
  flyingArrow.style.top = `${startY - startScrollY}px`;
  document.body.appendChild(flyingArrow);

  const updateAnimation = (currentTime) => {
    const progress = Math.min((currentTime - startTime) / duration, 1);
    const centerProgress = Math.min(progress / centerDuration, 1);
    const travelProgress = Math.max(
      0,
      (progress - centerDuration) / (1 - centerDuration),
    );
    const easedCenter =
      centerProgress < 0.5
        ? 4 * centerProgress ** 3
        : 1 - ((-2 * centerProgress + 2) ** 3) / 2;
    const easedTravel =
      travelProgress < 0.5
        ? 4 * travelProgress ** 3
        : 1 - ((-2 * travelProgress + 2) ** 3) / 2;
    const currentX =
      progress < centerDuration
        ? startX + (centerX - startX) * easedCenter
        : centerX + (endX - centerX) * easedTravel;
    const currentPageY =
      progress < centerDuration
        ? startY + (centerY - startY) * easedCenter
        : centerY + (endY - centerY) * easedTravel;
    const currentScrollY = startScrollY + scrollDistance * easedTravel;

    window.scrollTo({ top: currentScrollY, behavior: "instant" });
    flyingArrow.style.left = `${currentX}px`;
    flyingArrow.style.top = `${currentPageY - currentScrollY}px`;
    flyingArrow.style.opacity = String(1 - Math.max(0, (progress - 0.8) / 0.2));
    const rotation = Math.min(progress / centerDuration, 1) * 90;
    const scaleProgress = progress < centerDuration ? 0 : easedTravel;
    flyingArrow.style.transform = `translate(-50%, -50%) rotate(${rotation}deg) scale(${1 + scaleProgress * 0.25})`;

    if (progress < 1) {
      scrollAnimationFrame = window.requestAnimationFrame(updateAnimation);
      return;
    }

    scrollAnimationFrame = 0;
    flyingArrow?.remove();
    flyingArrow = null;
    launchingButton?.classList.remove("button--launching");
    launchingButton = null;
  };

  scrollAnimationFrame = window.requestAnimationFrame(updateAnimation);
}

export default function App() {
  const [photoAvailable, setPhotoAvailable] = useState(true);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    window.addEventListener("wheel", cancelScrollAnimation, { passive: true });
    window.addEventListener("touchstart", cancelScrollAnimation, { passive: true });
    window.addEventListener("keydown", cancelScrollAnimation);

    return () => {
      window.removeEventListener("wheel", cancelScrollAnimation);
      window.removeEventListener("touchstart", cancelScrollAnimation);
      window.removeEventListener("keydown", cancelScrollAnimation);
      cancelScrollAnimation();
    };
  }, []);

  function handleInteractiveClick(event) {
    const target = event.target;
    const control =
      target instanceof Element
        ? target.closest(
            ".site-nav a, .button, .site-nav__toggle, .appointment__submit",
          )
        : null;

    if (!control) {
      return;
    }

    const isPrimaryCta =
      control.matches(".button--primary[href=\"#agendamento\"]") &&
      control instanceof HTMLAnchorElement;
    const destination =
      control instanceof HTMLAnchorElement && control.hash
        ? document.querySelector(control.hash)
        : null;

    if (isPrimaryCta && destination) {
      event.preventDefault();

      if (window.location.hash !== control.hash) {
        window.history.pushState(null, "", control.hash);
      }

      animateCtaToDestination(control, destination);
      return;
    }

    if (typeof control.animate === "function") {
      control.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(0.94)", offset: 0.45 },
          { transform: "scale(1.03)", offset: 0.75 },
          { transform: "scale(1)" },
        ],
        { duration: 360, easing: "ease-out" },
      );
    }

    if (
      !(control instanceof HTMLAnchorElement) ||
      !control.hash ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    if (!destination) {
      return;
    }

    event.preventDefault();

    if (window.location.hash !== control.hash) {
      window.history.pushState(null, "", control.hash);
    }

    animateScrollTo(destination);
  }

  function handleAppointmentDateChange(event) {
    const input = event.currentTarget;
    const digits = input.value.replace(/\D/g, "").slice(0, 8);
    const formattedDate = [
      digits.slice(0, 2),
      digits.slice(2, 4),
      digits.slice(4, 8),
    ].filter(Boolean).join("/");

    setAppointmentDate(formattedDate);

    if (digits.length < 8) {
      input.setCustomValidity("");
      return;
    }

    const day = Number(digits.slice(0, 2));
    const month = Number(digits.slice(2, 4));
    const year = Number(digits.slice(4, 8));
    const parsedDate = new Date(year, month - 1, day);
    const isValidDate =
      parsedDate.getFullYear() === year &&
      parsedDate.getMonth() === month - 1 &&
      parsedDate.getDate() === day;

    input.setCustomValidity(isValidDate ? "" : "Informe uma data válida.");
  }

  function handlePhoneChange(event) {
    const digits = event.currentTarget.value.replace(/\D/g, "").slice(0, 11);
    const subscriber = digits.slice(2);
    let formattedPhone = digits ? `(${digits.slice(0, 2)}` : "";

    if (digits.length >= 2) {
      formattedPhone += ")";
    }

    if (digits.length > 2) {
      formattedPhone += ` ${subscriber.slice(0, 5)}`;
    }

    if (digits.length > 7) {
      formattedPhone += `-${subscriber.slice(5)}`;
    }

    setPhoneNumber(formattedPhone);
  }

  function handleAppointmentSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const name = formData.get("name");
    const phone = formData.get("phone");
    const service = formData.get("service");
    const date = formData.get("date");
    const time = formData.get("time");
    const notes = formData.get("notes");
    const formattedDate = date || "A combinar";
    const formattedTime = time || "A combinar";
    const message = [
      "Olá, gostaria de solicitar um agendamento de fisioterapia.",
      "",
      `Nome: ${name}`,
      `Telefone: ${phone}`,
      `Atendimento: ${service}`,
      `Data preferida: ${formattedDate}`,
      `Horário preferido: ${formattedTime}`,
      ...(notes ? [`Observações: ${notes}`] : []),
    ].join("\n");
    const whatsappUrl = `https://wa.me/5571984301033?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <header className="site-header" onClick={handleInteractiveClick}>
        <a className="site-brand" href="#inicio">
          Thiago Solidade
          <span>Fisioterapeuta</span>
        </a>
        <button
          className="site-nav__toggle"
          type="button"
          aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="site-nav-menu"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <i
            className={`fi ${mobileMenuOpen ? "fi-rr-cross-small" : "fi-rr-menu-burger"}`}
            aria-hidden="true"
          />
        </button>
        <nav
          className={`site-nav${mobileMenuOpen ? " site-nav--open" : ""}`}
          id="site-nav-menu"
          aria-label="Navegação principal"
          onClick={() => setMobileMenuOpen(false)}
        >
          <a href="#sobre">Sobre</a>
          <a className="site-nav__cta" href="#agendamento">Agendar Avaliação</a>
        </nav>
      </header>
      <main onClick={handleInteractiveClick}>
      <section className="hero" id="inicio" aria-labelledby="hero-title">
        <div className="hero__inner">
          <div className="hero__content">
            <BlurText
              as="p"
              className="hero__eyebrow"
              text="Fisioterapia em Salvador, Bahia"
              trigger="view"
              delay={35}
              stepDuration={0.4}
              blur={6}
              distance={16}
            />
            <BlurText
              as="h1"
              id="hero-title"
              className="hero__title"
              text="Cuidado atento. Movimento com propósito."
              trigger="view"
              delay={70}
              stepDuration={0.4}
              blur={10}
              distance={28}
            />
            <BlurText
              as="p"
              className="hero__copy"
              text="Um cuidado próximo e individual, construído com escuta, atenção e respeito ao seu ritmo."
              trigger="view"
              delay={40}
              stepDuration={0.4}
              blur={7}
              distance={18}
            />
            <div className="hero__actions">
              <a className="button button--primary" href="#agendamento">
                <span className="button__label">Agendar uma avaliação</span>
                <i
                  className="fi fi-rr-angle-small-right button__arrow"
                  aria-hidden="true"
                />
              </a>
              <a className="button button--secondary" href="#sobre">
                Conheça meu trabalho
              </a>
            </div>
          </div>
          <figure className="hero__portrait">
            <div className="hero__portrait-image">
              {photoAvailable ? (
                <img
                  src="/images/thiago-solidade.png"
                  alt="Thiago Solidade, fisioterapeuta"
                  width="768"
                  height="1152"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setPhotoAvailable(false)}
                />
              ) : (
                <div className="hero__portrait-placeholder" aria-hidden="true">
                  TS
                </div>
              )}
            </div>
            <figcaption>Atendimento com atenção a cada etapa.</figcaption>
          </figure>
        </div>
      </section>
      <section
        className="about"
        id="sobre"
        aria-labelledby="about-title"
      >
        <div className="about__inner">
          <div className="about__content">
            <BlurText
              as="p"
              className="about__eyebrow"
              text="Sobre mim"
              trigger="view"
              delay={35}
              stepDuration={0.24}
              blur={5}
              distance={14}
            />
            <BlurText
              as="h2"
              id="about-title"
              text="Cada pessoa tem uma história e um ritmo próprios."
              trigger="view"
              delay={65}
              stepDuration={0.32}
              blur={8}
              distance={22}
            />
            <p>
              Por isso, um bom cuidado começa com escuta, atenção e objetivos
              construídos em conjunto.
            </p>
            <p>
              Minha proposta é acompanhar você com presença e respeito em cada
              etapa, valorizando o progresso possível e o que faz sentido para
              a sua vida.
            </p>
            <div className="about__values" aria-label="Valores do atendimento">
              <span>Escuta</span>
              <span>Individualidade</span>
              <span>Movimento</span>
            </div>
          </div>
        </div>
      </section>
      <section
        className="appointment"
        id="agendamento"
        aria-labelledby="appointment-title"
      >
        <div className="appointment__inner">
          <div className="appointment__intro">
            <BlurText
              as="p"
              className="appointment__eyebrow"
              text="Vamos conversar"
              trigger="view"
              delay={35}
              stepDuration={0.24}
              blur={5}
              distance={14}
            />
            <BlurText
              as="h2"
              id="appointment-title"
              text="Seu próximo passo começa com uma conversa."
              trigger="view"
              delay={65}
              stepDuration={0.32}
              blur={8}
              distance={22}
            />
            <p>
              Preencha o formulário com seus dados e preferências. A mensagem
              será preparada no WhatsApp para você revisar e enviar.
            </p>
          </div>

          <form className="appointment__form" onSubmit={handleAppointmentSubmit}>
            <label>
              Nome completo
              <input
                autoComplete="name"
                name="name"
                placeholder="Como podemos chamar você?"
                required
              />
            </label>

            <label>
              <span className="appointment__field-label">
                <i className="fi fi-rr-phone-call" aria-hidden="true" />
                Seu telefone
              </span>
              <input
                autoComplete="tel"
                inputMode="tel"
                maxLength={15}
                name="phone"
                placeholder="(00) 00000-0000"
                pattern="\(\d{2}\) \d{5}-\d{4}"
                required
                type="tel"
                title="Use o formato (DD) 00000-0000."
                onChange={handlePhoneChange}
                value={phoneNumber}
              />
            </label>

            <label>
              Tipo de atendimento
              <select defaultValue="" name="service" required>
                <option disabled value="">Selecione uma opção</option>
                <option>Avaliação fisioterapêutica</option>
                <option>Reabilitação</option>
                <option>Orientação sobre atendimento</option>
                <option>Outro</option>
              </select>
            </label>

            <div className="appointment__date-row">
              <label>
                <span className="appointment__field-label">
                  <i className="fi fi-rr-calendar" aria-hidden="true" />
                  Data preferida
                </span>
                <input
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={10}
                  name="date"
                  onChange={handleAppointmentDateChange}
                  pattern="\d{2}/\d{2}/\d{4}"
                  placeholder="DD/MM/AAAA"
                  title="Use o formato DD/MM/AAAA."
                  type="text"
                  value={appointmentDate}
                />
              </label>
              <label>
                <span className="appointment__field-label">
                  <i className="fi fi-rr-clock" aria-hidden="true" />
                  Horário preferido
                </span>
                <input name="time" type="time" />
              </label>
            </div>

            <label>
              Observações (opcional)
              <textarea
                name="notes"
                placeholder="Conte brevemente como podemos ajudar."
                rows="3"
              />
            </label>

            <button className="appointment__submit" type="submit">
              <i className="fi fi-brands-whatsapp" aria-hidden="true" />
              <span>Continuar pelo WhatsApp</span>
            </button>
            <p className="appointment__privacy">
              O WhatsApp será aberto com a mensagem pronta. Você confirma o envio.
            </p>
          </form>
        </div>
      </section>
      </main>
      <footer className="site-footer">
        <p>
          © {new Date().getFullYear()} Thiago Solidade. Todos os direitos reservados.
        </p>
        <p className="site-footer__attribution">
          Ícones por <a href="https://www.flaticon.com/uicons">Flaticon</a>
        </p>
      </footer>
    </>
  );
}
