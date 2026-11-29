import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ProfileComponent } from './profile.component';
import { environment } from '../../../environments/environment';
import { Category, MyProfile } from '../../core/models';
import { USER, storeSession } from '../../core/testing/test-helpers';

const CATEGORIES: Category[] = [
  { id: 1, name: 'Bares', description: null },
  { id: 2, name: 'Museos', description: null },
  { id: 3, name: 'Parques', description: null }
];

const profile = (categories: MyProfile['Categories']): MyProfile => ({
  ...USER,
  createdAt: '2026-01-10T00:00:00.000Z',
  Profile: null,
  Recommendations: [],
  stats: { recommendations: 0, favorites: 0 },
  Categories: categories
});

describe('ProfileComponent', () => {
  let fixture: ComponentFixture<ProfileComponent>;
  let http: HttpTestingController;
  const meUrl = `${environment.apiUrl}/users/me`;

  // levanta el perfil con las categorías indicadas y responde las llamadas iniciales
  function setup(categories: MyProfile['Categories']) {
    storeSession(USER);
    TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    fixture = TestBed.createComponent(ProfileComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(meUrl).flush(profile(categories));
    http.expectOne(`${environment.apiUrl}/favorites`).flush([]);
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;
  const shown = () => Array.from(el().querySelectorAll('.pref-chip')).map((c) => c.textContent?.trim());
  const options = () => Array.from(el().querySelectorAll<HTMLButtonElement>('button.chip-option'));

  function startEditing() {
    (el().querySelector('.btn-edit') as HTMLButtonElement).click();
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/categories`).flush(CATEGORIES);
    fixture.detectChanges();
  }

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('muestra como chips las categorías elegidas en el perfil', () => {
    setup([{ id: 2, name: 'Museos' }, { id: 3, name: 'Parques' }]);
    expect(shown()).toEqual(['Museos', 'Parques']);
    expect(el().querySelector('.pref-empty')).toBeNull();
  });

  it('sin categorías muestra un texto vacío y ningún chip', () => {
    setup([]);
    expect(shown()).toEqual([]);
    expect(el().querySelector('.pref-empty')?.textContent).toContain('Todavía no elegiste');
  });

  it('al editar muestra todas las categorías con las elegidas marcadas (aria-pressed)', () => {
    setup([{ id: 2, name: 'Museos' }]);
    startEditing();

    expect(options().map((b) => b.textContent?.trim())).toEqual(['Bares', 'Museos', 'Parques']);
    expect(options().every((b) => b.type === 'button')).toBeTrue();
    expect(options().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  });

  it('al tocar un chip lo marca y al volver a tocarlo lo desmarca, sin tocar los demás', () => {
    setup([{ id: 2, name: 'Museos' }]);
    startEditing();

    options()[0].click();
    fixture.detectChanges();
    expect(options().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'true', 'false']);

    options()[1].click();
    fixture.detectChanges();
    expect(options().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
  });

  it('saveProfile manda categoryIds con la selección actual', () => {
    setup([{ id: 2, name: 'Museos' }]);
    startEditing();
    options()[2].click(); // suma Parques

    fixture.componentInstance.saveProfile();

    const req = http.expectOne({ method: 'PUT', url: meUrl });
    expect(req.request.body.categoryIds).toEqual([2, 3]);
    expect(req.request.body.nickname).toBe('mateo');
    req.flush({ user: USER });
    http.expectOne(meUrl).flush(profile([{ id: 2, name: 'Museos' }, { id: 3, name: 'Parques' }]));
  });

  it('si se desmarcan todas manda categoryIds vacío para borrarlas', () => {
    setup([{ id: 2, name: 'Museos' }]);
    startEditing();
    options()[1].click();

    fixture.componentInstance.saveProfile();

    const req = http.expectOne({ method: 'PUT', url: meUrl });
    expect(req.request.body.categoryIds).toEqual([]);
    req.flush({ user: USER });
    http.expectOne(meUrl).flush(profile([]));
  });

  it('cancelar la edición no guarda nada ni cambia las categorías mostradas', () => {
    setup([{ id: 2, name: 'Museos' }]);
    startEditing();
    options()[0].click();

    fixture.componentInstance.cancelEdit();
    fixture.detectChanges();

    http.expectNone({ method: 'PUT', url: meUrl });
    expect(shown()).toEqual(['Museos']);
  });
});
