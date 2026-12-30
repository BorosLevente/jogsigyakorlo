# Útmutató a közös haladáshoz

Egyszer kell egy privát repót készítened. Utána minden eszközön egyszer kell megadnod egy tokent.

## 1. Privát repó

1. Jelentkezz be a GitHubra, és nyisd meg [az új repó oldalát](https://github.com/new?name=kresz-adat&visibility=private).
2. A név legyen `kresz-adat`, a láthatóság pedig **Private**.
3. Kattints a **Create repository** gombra. Mást nem kell beállítanod.

## 2. Token

1. Nyisd meg [az előre kitöltött tokenűrlapot](https://github.com/settings/personal-access-tokens/new?name=Jogsigyakorlo&expires_in=366&contents=write). Ha a GitHub kéri, erősítsd meg az e-mail-címedet.
2. **Expiration:** a lejárat legfeljebb 366 nap. Lejárat után új token kell, a haladásod megmarad.
3. **Repository access:** válaszd az **Only select repositories** lehetőséget, és csak a `kresz-adat` repót jelöld ki.
4. **Permissions:** a **Contents** legyen **Read and write**. A Metadata olvasási jog magától bekerül, más nem kell.
5. Kattints a **Generate token** gombra, és másold ki a tokent. A GitHub csak egyszer mutatja meg.

## 3. Megadás az oldalon

1. Az oldal alján nyisd meg a **Beállítások** oldalt.
2. Illeszd be a tokent, majd **Mentés és szinkronizálás**.
3. Ismételd meg a másik eszközödön is. Legjobb, ha mindegyikhez külön tokent készítesz: ha elveszik a telefonod, elég azt az egyet visszavonni.

## 4. PDF hozzáadása

1. Nyisd meg a `kresz-adat` repót a GitHubon, majd **Add file → Upload files**.
2. Húzd be a PDF-et, és kattints a **Commit changes** gombra. Böngészőből fájlonként legfeljebb 25 MB tölthető fel.
3. A PDF megjelenik az oldal alján az **Anyagaim** menüpontban.

A nyilvános `jogsigyakorlo` repóba soha ne tölts fel PDF-et.

## Jó tudni

- **Internet nélkül** is gyakorolhatsz. A változások az eszközön gyűlnek, és a következő kapcsolódáskor feltöltődnek.
- **Minden eszköz a saját fájljába ír** (`progress/<eszköz>.json`), ezért nem írják felül egymást. Ha ugyanazt a kérdést mindkettőn megválaszoltad, a későbbi válasz számít.
- **A félbehagyott próbavizsga** nem kerül át másik eszközre, csak a befejezett eredménye.
- **A token titkosítás nélkül** van a böngészőben. Ha a GitHub-fiókodban más Pages-oldalad is van, az ugyanazon a címen fut, és elvileg hozzáférhet.
- **Elveszett eszköz:** a [tokenek listájában](https://github.com/settings/personal-access-tokens) töröld a hozzá tartozó tokent.
