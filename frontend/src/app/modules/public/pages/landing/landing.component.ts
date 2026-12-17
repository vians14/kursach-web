import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DateRuPipe } from '../../../../shared/pipes/date-ru.pipe';

/**
 * Открытая страница: рассказывает, зачем нужна аптечка дома.
 * Никаких технических подробностей — только польза для посетителя.
 */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, DateRuPipe],
  template: `
    <section class="hero">
      <div class="hero__content">
        <span class="eyebrow">Домашняя аптечка</span>
        <h1>Лекарства под контролем —<br />и ни одной просроченной упаковки</h1>
        <p class="hero__lead">
          Записывайте, что лежит в аптечке, следите за сроками годности и заранее
          знайте, что пора купить. Всё в одном месте, без бумажек и блокнотов.
        </p>
        <div class="hero__actions">
          <a class="btn btn--primary btn--lg" routerLink="/auth/register">Начать вести аптечку</a>
          <a class="btn btn--ghost btn--lg" routerLink="/auth/login">У меня есть аккаунт</a>
        </div>
        <p class="hero__hint">
          Бесплатно и без лишнего: достаточно почты, чтобы завести личную аптечку.
        </p>
      </div>

      <div class="hero__preview">
        <div class="demo-card demo-card--expired">
          <div class="demo-card__top">
            <strong>Парацетамол</strong>
            <span class="pill pill--red">просрочено</span>
          </div>
          <span class="demo-card__meta">Обезболивающее · таблетки · 500 мг</span>
          <span class="demo-card__date">Годен до {{ '2026-12-04' | dateRu }}</span>
        </div>

        <div class="demo-card demo-card--soon">
          <div class="demo-card__top">
            <strong>Ибупрофен</strong>
            <span class="pill pill--amber">истекает</span>
          </div>
          <span class="demo-card__meta">Обезболивающее · таблетки · 200 мг</span>
          <span class="demo-card__date">Годен до {{ '2026-12-21' | dateRu }}</span>
        </div>

        <div class="demo-card demo-card--ok">
          <div class="demo-card__top">
            <strong>Витамин D3</strong>
            <span class="pill pill--green">в порядке</span>
          </div>
          <span class="demo-card__meta">Витамины · капсулы · 2000 МЕ</span>
          <span class="demo-card__date">Годен до {{ '2027-01-20' | dateRu }}</span>
        </div>
      </div>
    </section>

    <section class="features">
      @for (f of features; track f.title) {
        <article class="feature-card">
          <span class="feature-card__icon">{{ f.icon }}</span>
          <h3>{{ f.title }}</h3>
          <p>{{ f.text }}</p>
        </article>
      }
    </section>

    <section class="cta">
      <h2>Порядок в аптечке начинается с одной записи</h2>
      <p>Добавьте первое лекарство и укажите срок годности — дальше приложение всё запомнит за вас.</p>
      <a class="btn btn--primary btn--lg" routerLink="/auth/register">Создать аптечку</a>
    </section>
  `,
})
export class LandingComponent {
  protected readonly features = [
    {
      icon: '💊',
      title: 'Вся аптечка на одном экране',
      text: 'Обезболивающие, витамины, антибиотики и всё остальное — по категориям, с поиском и сортировкой.',
    },
    {
      icon: '⏳',
      title: 'Сроки годности под контролем',
      text: 'Просроченные упаковки сразу видно, а те, что истекают в ближайший месяц, отмечены отдельно.',
    },
    {
      icon: '🔔',
      title: 'Напоминания о приёме',
      text: 'Укажите время — и приложение напомнит, когда пора принять лекарство, чтобы ничего не пропустить.',
    },
    {
      icon: '📝',
      title: 'История приёма',
      text: 'Видно, что и когда вы принимали. Полезно, когда врач спрашивает, чем лечились.',
    },
    {
      icon: '🛒',
      title: 'Готовый список в аптеку',
      text: 'То, что закончилось или скоро истечёт, собирается в список, который можно распечатать или сохранить.',
    },
    {
      icon: '🔒',
      title: 'Только ваши данные',
      text: 'Аптечка привязана к вашему аккаунту: содержимое видите только вы.',
    },
  ];
}