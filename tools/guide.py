import base64
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

from PIL import Image

root = Path(__file__).resolve().parents[1]
release = root / 'release'
gallery = release / 'views'
links = json.loads((gallery / 'views.json').read_text())
tour = [
    ('cafe', 'Mac Café', 'Opening view', 'Start by the couches. Follow the wood aisle to the three doors beside the stage.'),
    ('ceiling', 'Café ceiling', 'Mac Café', 'Look up at the painted plaster. The edges of the light fixtures cast soft shadows across it.'),
    ('windows', 'Window light', 'Mac Café', 'Look for the woven shades, sash lifts and frames in the afternoon sun.'),
    ('doors', 'Café doors', 'Mac Café', 'The middle door stands open. Walk through it to enter the hall.'),
    ('hall', 'Main corridor', 'Lobby', 'The mail alcove is on the right. The weekly board and closed stair door are on the left, just before reception.'),
    ('mail', 'Mail alcove', 'Mail Alcove', 'Light from the transom falls across the rows of wooden cubbies. The drinking fountains are on the left.'),
    ('cubbies', 'Mail cubbies', 'Mail Alcove', 'Look along the shelf edges for brass label holders, folded envelopes and small stacks of paper. The labels are anonymous.'),
    ('fountains', 'Drinking fountains', 'Mail Alcove', 'Two stainless basins sit at different heights on the wall across from the longer bank of mailboxes.'),
    ('main-stairs', 'Stair entrance', 'Lobby', 'The oak stair door between the weekly noticeboard and reception stays closed.'),
    ('trophies', 'Trophy case', 'Lobby', 'Look through the glass at the plaques, cups and tall column trophies beside the mail alcove.'),
    ('restrooms', 'Restroom doors', 'Lobby', 'Look down the hall toward the café. The restroom doors flank the display recess opposite reception.'),
    ('kiosk', 'Lobby display', 'Lobby', 'Move a little to either side to see the reflection of the front desk travel across the dark screen.'),
    ('desk', 'Front desk', 'Lobby', 'Follow the curved oak counter around the corner. Its polished stone top catches the panel lights above.'),
    ('counter', 'Reception counter', 'Lobby', 'Look over the counter at the clock, monitors and parcels. The staff area stays closed.'),
    ('stairs', 'East steps', 'Cross hall', 'Three stone steps rise to a carpeted landing. The ochre and slate paint follows the handrails to a closed door.'),
    ('ramp', 'West ramp', 'Cross hall', 'Follow the handrail up the wood ramp beside the portrait and the map.'),
    ('landing', 'West landing', 'Cross hall', 'Look the length of the hall from the opposite landing. Walk down the ramp to return to reception.'),
    ('map', 'World map', 'Cross hall', 'A print under glass marks the turn toward Smitty. The map was redrawn for this reconstruction.'),
    ('foyer', 'Toward the foyer', 'Lobby', 'Continue past the map. The foyer bench is on the left and the entrance to Smitty is on the right.'),
    ('foyer-wall', 'Foyer mirrors', 'Foyer', 'Look for the two convex mirrors above the dedication plaque beside the entrance to Smitty.'),
    ('vestibule', 'Vestibule', 'Vestibule', 'Look through the inner doors toward the curved desk. The café is visible at the far end of the hall.'),
    ('bench', 'Foyer bench', 'Seated view', 'Sit below the display cases, facing the glass doors to Smitty. Stand up to cross the hall.'),
    ('smitty-doors', 'Divided glass doors', 'Foyer', 'Step between the two open doors into Smitty. The floor changes from wood to carpet.'),
    ('smitty', 'Smitty', 'Game lounge', 'Look past the saucer chair and sectionals toward the pool table, table tennis, vending machines and piano.'),
    ('pool', 'Pool table', 'Smitty', 'The green felt, striped balls and metal trim are modeled up close. The cue rack is on the opposite wall.'),
    ('table-tennis', 'Table tennis', 'Smitty', 'See the roller shades reflected in the blue table. Walk around the net to the windows.'),
    ('machines', 'Vending machines', 'Smitty', 'Walk around the last table to reach the three machines. Find the coils and foil packets behind the glass.'),
    ('drinks', 'Drink selectors', 'Smitty', 'Step up to the red machine to see the rolled rims, recessed lids and pull tabs. The package designs are illustrative.'),
    ('piano', 'Upright piano', 'Smitty', 'The piano and its chair share the back wall with the vending machines. You can sit at the piano.'),
    ('sofa', 'Window seats', 'Seated view', 'Take a seat opposite the windows. Press C or use the camera to keep a photo of this view.'),
]
if set(links) != {row[0] for row in tour}:
    raise ValueError('Capture all the indoor views first using UHD=1 SHOTS=release/views npm run test:hall')

thumbs = gallery / 'thumbs'
thumbs.mkdir(exist_ok=True)
files = [release / 'Mac-Cafe.html']
for name, *_ in tour:
    photo = gallery / f'{name}.jpg'
    thumb = thumbs / photo.name
    with Image.open(photo) as image:
        if image.size != (3840, 2160):
            raise ValueError(f'Expected a 4K capture for {name}')
        image.thumbnail((384, 216), Image.Resampling.LANCZOS)
        image.save(thumb, quality=90, optimize=True)
    files.extend([photo, thumb])

def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

font = root / 'public' / 'font'
html = Path(__file__).with_name('guide.html').read_text()
html = html.replace('FONT_DATA', encoded(font / 'instrumentsans.ttf'))
html = html.replace('FONT_LICENSE', (font / 'instrumentsans.txt').read_text())
html = html.replace('TOUR_DATA', json.dumps([(*row, links[row[0]]) for row in tour]))
index = gallery / 'index.html'
index.write_text(html)
files.append(index)
with TemporaryDirectory(dir=release) as folder:
    package = Path(folder) / 'McConnell-Interiors.zip'
    with ZipFile(package, 'w') as archive:
        for file in files:
            archive.write(file, file.relative_to(release), ZIP_STORED if file.suffix == '.jpg' else ZIP_DEFLATED)
    package.replace(release / package.name)
print(f'Packaged {len(tour)} full-resolution indoor views, the guide and the portable walkthrough.')
