/**
 * Stub de seed.
 *
 * Le vrai peuplement (Elements, Stickers, Templates, catalogue Apps) est
 * implémenté au chantier 8. Le câblage de la commande `prisma db seed`
 * sera ajouté à ce moment-là, en même temps que le PrismaClient et les
 * données à insérer.
 */
async function main(): Promise<void> {
  console.log('Seed à implémenter dans les chantiers suivants.');
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });