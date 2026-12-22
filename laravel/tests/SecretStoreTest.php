<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\DB;
use WorkflowEngine\Contracts\RestConnectionRepositoryInterface;
use WorkflowEngine\Contracts\SecretStoreInterface;
use WorkflowEngine\Laravel\Security\LaravelSecretStore;
use WorkflowEngine\Rest\AuthType;
use WorkflowEngine\Rest\RestConnection;
use WorkflowEngine\Security\SecretException;

/** Zugangsdaten mit dem APP_KEY der Host-App, auch nach dessen Wechsel. */
final class SecretStoreTest extends TestCase
{
    private const string CIPHER = 'AES-256-CBC';

    public function testRoundTrip(): void
    {
        $store = $this->service(SecretStoreInterface::class);
        $cipher = $store->encrypt('geheim');

        self::assertStringNotContainsString('geheim', $cipher);
        self::assertSame('geheim', $store->decrypt($cipher)->reveal());
        self::assertFalse($store->needsReencryption($cipher));
    }

    public function testAfterAKeyChangeThePreviousKeyStillReads(): void
    {
        $old = random_bytes(32);
        $cipher = self::store($old)->encrypt('geheim');
        $store = self::store(random_bytes(32), [$old]);

        self::assertSame('geheim', $store->decrypt($cipher)->reveal());
        self::assertTrue($store->needsReencryption($cipher));
        self::assertFalse($store->needsReencryption($store->encrypt('geheim')));
    }

    public function testAnUnknownKeyOrFormatIsRefusedWithoutTheText(): void
    {
        $cipher = self::store(random_bytes(32))->encrypt('geheim');
        $store = self::store(random_bytes(32));
        foreach ([$cipher, 'v1:abc:def', 'laravel:kaputt', ''] as $text) {
            self::assertTrue($store->needsReencryption($text));
            try {
                $store->decrypt($text);
                self::fail("Entschlüsselt: {$text}");
            } catch (SecretException $e) {
                self::assertStringNotContainsString('kaputt', $e->getMessage());
            }
        }
    }

    public function testTheCommandReencryptsStoredSecrets(): void
    {
        $old = random_bytes(32);
        $this->laravel()->instance('encrypter', (new Encrypter(random_bytes(32), self::CIPHER))->previousKeys([$old]));
        $connections = $this->service(RestConnectionRepositoryInterface::class);
        $connections->saveConnection(new RestConnection('crm', 'CRM', 'https://crm.example.org', AuthType::Bearer, encryptedSecret: self::store($old)->encrypt('geheim')));

        self::assertStringContainsString('1 Verbindung', $this->artisanOk('wrkflw:rotate-secrets'));
        self::assertStringContainsString('0 Verbindung', $this->artisanOk('wrkflw:rotate-secrets'));

        $stored = DB::table('wf_rest_connection')->value('secret');
        self::assertIsString($stored);
        self::assertSame('geheim', $this->service(SecretStoreInterface::class)->decrypt($stored)->reveal());
    }

    /**
     * @param list<string> $previous
     */
    private static function store(string $key, array $previous = []): LaravelSecretStore
    {
        return new LaravelSecretStore((new Encrypter($key, self::CIPHER))->previousKeys($previous), self::CIPHER);
    }
}
