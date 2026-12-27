import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from build import build
from kochbuch import ROOT, create


class KochbuchTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        for file in ("Template.md", "kochbuch.py"):
            shutil.copyfile(ROOT / file, self.root / file)
        (self.root / "recipes").mkdir()

    def index(self):
        return (self.root / "_site/index.html").read_text(encoding="utf-8")

    def test_terminal(self):
        cmd = [sys.executable, "-S", "kochbuch.py", "neu", "Käse & Öl: süß", "-k", "Dips"]
        subprocess.run(cmd, cwd=self.root, check=True, capture_output=True)
        path = self.root / "recipes/kaese-oel-suess.md"
        self.assertIn("Zutaten", path.read_text(encoding="utf-8"))
        self.assertEqual(build(self.root), 1)
        self.assertIn('data-category="Dips"', self.index())
        self.assertIn("Käse &amp; Öl: süß", self.index())
        self.assertIn('href="r/kaese-oel-suess.html"', self.index())
        self.assertIn('class="fallback"', self.index())
        path.write_text("Test", encoding="utf-8")
        self.assertNotEqual(subprocess.run(cmd, cwd=self.root, capture_output=True).returncode, 0)
        self.assertEqual(path.read_text(encoding="utf-8"), "Test")

    def test_template_and_removal(self):
        recipes = self.root / "recipes"
        shutil.copyfile(ROOT / "Template.md", recipes / "Template.md")
        path = recipes / "Suppe.MD"
        path.write_text("---\ntitle: Suppe\ncategory: Suppen\n---\n## Zutaten\n- Lauch", encoding="utf-8")
        self.assertEqual(build(self.root), 1)
        self.assertIn("Lauch", self.index())
        self.assertIn('data-category="Suppen"', self.index())
        path.unlink()
        self.assertEqual(build(self.root), 0)
        self.assertNotIn("Suppen", self.index())
        self.assertFalse((self.root / "_site/r/suppe.html").exists())

    def test_invalid_recipe(self):
        path = create(self.root, "Test", "Kategorie")
        for error in ["time: -5", "image: fehlt.webp", "image: ../privat.jpg", "tags: falsch"]:
            path.write_text(f"---\ntitle: Test\ncategory: A\n{error}\n---\nText", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "test.md"):
                build(self.root)

    def test_escape(self):
        path = create(self.root, "<script>Test</script>", '"A" & "B"')
        with path.open("a", encoding="utf-8") as file:
            file.write("\n<script>alert(1)</script>\n")
        build(self.root)
        html = (self.root / "_site/r/script-test-script.html").read_text(encoding="utf-8")
        self.assertNotIn("<script>", html + self.index())
        self.assertIn("&lt;script&gt;", html)

    def test_git_order(self):
        def git(*args):
            subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.org",
                            *args], cwd=self.root, check=True, capture_output=True)
        git("init")
        create(self.root, "Apfel", "Obst")
        git("add", "recipes")
        git("commit", "-m", "Apfel")
        create(self.root, "Zitrone", "Obst")
        build(self.root)
        self.assertLess(self.index().index("Zitrone"), self.index().index("Apfel"))

    def test_tutorials(self):
        path = self.root / "techniken"
        path.mkdir()
        (path / "messer.md").write_text(
            "# Messer\n\n## Julienne\n\nFeine **Streifen** schneiden.\n\n## Brunoise\n\nWürfeln.\n",
            encoding="utf-8")
        self.assertEqual(build(self.root), 0)
        self.assertIn('data-category="Grundtechniken"', self.index())
        self.assertEqual(self.index().count("<details>"), 2)
        self.assertIn("<strong>Streifen</strong>", self.index())
        self.assertNotIn("Portionen", self.index())

    def test_shared_sauce(self):
        path = create(self.root, "Béchamel", "Grundsaucen")
        content = path.read_text(encoding="utf-8")
        path.write_text(content.replace("tags: []", "schools: [Frankreich, Italien]"), encoding="utf-8")
        self.assertEqual(build(self.root), 1)
        self.assertIn('data-schools="Frankreich Italien"', self.index())
        self.assertEqual(self.index().count('href="r/bechamel.html"'), 1)

    def test_multiple_categories(self):
        cmd = [sys.executable, "-S", "kochbuch.py", "neu", "Ragù",
               "-k", "Grundsaucen", "-k", "Fleisch und BBQ", "-k", "Grundsaucen"]
        subprocess.run(cmd, cwd=self.root, check=True, capture_output=True)
        self.assertEqual(build(self.root), 1)
        html = self.index()
        self.assertEqual(html.count('href="r/ragu.html"'), 1)
        self.assertEqual(html.count('button data-category="Fleisch und BBQ"'), 1)
        self.assertEqual(html.count('button data-category="Grundsaucen"'), 1)
        self.assertIn('Grundsaucen · Fleisch und BBQ', html)
        self.assertIn('data-categories="[&quot;Grundsaucen&quot;, &quot;Fleisch und BBQ&quot;]"', html)

    def test_country_tags_from_terminal(self):
        subprocess.run([sys.executable, "-S", "kochbuch.py", "neu", "Test", "-k", "Beilagen",
                        "-l", "Österreich", "--land", "Deutschland", "-l", "Österreich"],
                       cwd=self.root, check=True, capture_output=True)
        self.assertEqual(build(self.root), 1)
        html = self.index()
        self.assertIn('data-countries="[&quot;Österreich&quot;, &quot;Deutschland&quot;]"', html)
        self.assertEqual(html.count("<option>Österreich</option>"), 1)
        self.assertNotIn('data-category="Deutschland"', html)
        detail = (self.root / "_site/r/test.html").read_text(encoding="utf-8")
        self.assertIn('href="../index.html?land=%C3%96sterreich"', detail)
        self.assertIn('href="../index.html?land=Deutschland"', detail)

    def test_country_metadata(self):
        path = self.root / "recipes/test.md"
        def write(value):
            path.write_text(f"---\ntitle: Test\ncategory: Brot\n{value}\n---\nText", encoding="utf-8")
        for value in ("", "countries: []", "countries:"):
            write(value)
            build(self.root)
            self.assertIn('data-countries="[]"', self.index())
            self.assertNotIn('class="countries"', (self.root / "_site/r/test.html").read_text())
        write("countries: Bosnien & Herzegowina")
        build(self.root)
        self.assertIn("<option>Bosnien &amp; Herzegowina</option>", self.index())
        write("countries: [Italien, 4]")
        with self.assertRaisesRegex(ValueError, "test.md: countries"):
            build(self.root)

    def test_invalid_categories(self):
        path = create(self.root, "Test", "Kategorie")
        for value in ("[]", "[Brot, ' ']", "[Pasta, 3]", "null"):
            path.write_text(f"---\ntitle: Test\ncategory: {value}\n---\nText", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "test.md: category"):
                build(self.root)
