"use strict";
const pin=(terminal,target,hint='',color='signal')=>({terminal,target,hint,color});
const r=(id,label,value,min,max,step,unit='')=>({id,label,value,min,max,step,unit});
const c=(id,label,value,options)=>({id,label,value,options});
const q=(question,options,answer,why)=>({question,options,answer,why});
const code=(language,source,edit)=>({language,source:source.trim(),edit});
const labs=[
{
 id:'00',name:'Pre-lab: IoT fundamentals',short:'IoT fundamentals',app:'Smart mechanical test bench',board:'Arduino Uno',family:'uno',type:'blink',
 aim:'Identify the controller, sensor, actuator and communication path before building an IoT system.',
 concept:'A microcontroller reads a physical signal, executes a program and drives an output. An IoT system additionally exchanges data over a network. Arduino Uno is convenient for digital I/O; ESP32 and ESP8266 integrate Wi-Fi; Raspberry Pi Pico is a microcontroller (the standard Pico has no Wi-Fi). A Raspberry Pi single-board computer runs an operating system.',
 components:['Arduino Uno','LED + 220–330 Ω resistor','USB power','Breadboard and wires'],
 pins:[pin('LED anode via resistor','D13','Current-limiting resistor in series'),pin('LED cathode','GND','Common return','ground')],
 formula:'Blink period = 2 × delay; frequency = 1000 / period (Hz, if ms).',
 safety:'Use a low-voltage board and verify polarity. A microcontroller pin cannot drive a motor directly.',
 fields:[r('supply','USB power available',1,0,1,1)], 
 code:code('Arduino C++',`const int LED_PIN = 13;
const int DELAY_MS = 500;  // change 200–1500
void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(DELAY_MS);
  digitalWrite(LED_PIN, LOW);
  delay(DELAY_MS);
}`,[{name:'DELAY_MS',value:500,min:200,max:1500,step:100,unit:'ms'}]),
 tests:['Power ON and observe LED cycling.','Change DELAY_MS and compare blink frequency.','Turn simulated USB power off and check that output stops.'],
 trace:['Initialize GPIO output and serial monitor.','Advance elapsed time and calculate blink phase.','Write HIGH or LOW to the LED.','Return to loop and repeat.'],
 questions:[q('Which board has built-in Wi-Fi?',['Arduino Uno R3','ESP32','Standard Pico'],1,'ESP32 has an integrated Wi-Fi radio.'),q('Why is a resistor connected in series with an LED?',['Increase supply voltage','Limit LED current','Store sensor readings'],1,'It limits current and protects the LED and output pin.')]
},
{
 id:'01',name:'Switch status on LED',short:'Switch + LED',app:'Machine run-status panel',board:'Arduino Uno',family:'uno',type:'switch',
 aim:'Read a push-button switch and indicate machine RUN/IDLE status using an LED.',
 concept:'With INPUT_PULLUP, an open switch reads HIGH and a pressed switch tied to GND reads LOW. The program inverts this active-low input to turn an external LED on.',
 components:['Arduino Uno','Push-button','LED + 220–330 Ω resistor','Breadboard'],
 pins:[pin('Switch terminal A','D7','Internal pull-up: active LOW'),pin('Switch terminal B','GND','','ground'),pin('LED anode via resistor','D11'),pin('LED cathode','GND','','ground')],
 formula:'RUN = (digitalRead(SWITCH_PIN) == LOW); utilization = run time / elapsed time × 100%.',
 safety:'A real machine requires an appropriately rated safety system; this is only an indicator model.',
 fields:[c('pressed','Machine command','Released',['Released','Pressed'])],
 code:code('Arduino C++',`const int SWITCH_PIN = 7;
const int LED_PIN = 11;
const int SAMPLE_MS = 500; // change 200–1500
void setup() {
  pinMode(SWITCH_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  bool running = digitalRead(SWITCH_PIN) == LOW;
  digitalWrite(LED_PIN, running ? HIGH : LOW);
  Serial.println(running ? "RUN" : "IDLE");
  delay(SAMPLE_MS);
}`,[{name:'SAMPLE_MS',value:500,min:200,max:1500,step:100,unit:'ms'}]),
 tests:['Release the switch: LED OFF.','Press and hold: LED ON.','Release again; verify RUN/IDLE and observe utilization.'],
 trace:['Configure input pull-up and LED output.','Read switch digital value.','Invert active-low logic.','Write output and report status.'],
 questions:[q('With INPUT_PULLUP, the switch pressed to ground reads…',['HIGH','LOW','Analog voltage only'],1,'Ground gives a logic LOW.'),q('Which variable is useful for production utilization?',['Run time / elapsed time','Wire colour','LED resistance alone'],0,'Utilization is a time ratio.')]
},
{
 id:'02',name:'IR obstacle detection',short:'IR sensor + LED',app:'Conveyor part detection',board:'ESP32',family:'esp32',type:'ir',
 aim:'Interface an infrared obstacle sensor and indicate detection with an LED and buzzer.',
 concept:'A reflective IR module detects nearby surfaces; the digital comparator changes state when returned IR crosses its sensitivity threshold. An active-low module is assumed. Production counting requires detecting transitions rather than repeatedly counting a held object.',
 components:['ESP32','3.3 V-compatible IR module','LED + resistor','Low-voltage active buzzer / driver model'],
 pins:[pin('IR VCC','3V3','','power'),pin('IR GND','GND','','ground'),pin('IR OUT','GPIO27','Active LOW'),pin('LED anode via resistor','GPIO25'),pin('LED cathode','GND','','ground'),pin('Buzzer signal / driver','GPIO26'),pin('Buzzer GND','GND','','ground')],
 formula:'Object detected if distance ≤ sensitivity range; count rising detection edges, not every sample.',
 safety:'The manual uses board aliases on an ESP32 example; this simulation selects explicit ESP32 GPIOs. Confirm module output is 3.3 V compatible.',
 fields:[r('distance','Part distance from IR sensor',18,1,40,1,'cm'),r('range','IR sensitivity range',12,4,25,1,'cm')],
 code:code('Arduino C++',`const int IR_PIN = 27;
const int LED_PIN = 25;
const int BUZZER_PIN = 26;
const int SAMPLE_MS = 500; // change 200–1500
void setup() {
  pinMode(IR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  bool detected = digitalRead(IR_PIN) == LOW;
  digitalWrite(LED_PIN, detected);
  digitalWrite(BUZZER_PIN, detected);
  Serial.println(detected ? "PART DETECTED" : "CLEAR");
  delay(SAMPLE_MS);
}`,[{name:'SAMPLE_MS',value:500,min:200,max:1500,step:100,unit:'ms'}]),
 tests:['Move part beyond detection range.','Move part within range and hold it.','Remove and reintroduce it; note edge count.'],
 trace:['Set IR input and indicators.','Read comparator output.','Determine active-low detection.','Update LED/buzzer and serial. The simulator also logs detection edges.'],
 questions:[q('A part stays in front of an IR module. How should a production counter count it?',['Every loop','Once per detection edge','Never'],1,'Detecting an edge prevents multiple counts while held.'),q('Can a generic IR module accurately measure distance in cm?',['Always','No; comparator gives a threshold detection','Only via Wi-Fi'],1,'Digital detection depends on reflectivity and calibration.')]
},
{
 id:'03',name:'DHT11 cloud monitoring',short:'DHT11 + cloud',app:'Workshop climate dashboard',board:'ESP32',family:'esp32',type:'climate',
 aim:'Measure temperature and relative humidity, upload the readings to a simulated cloud dashboard, and test a temperature alarm.',
 concept:'DHT11 returns digital temperature and relative humidity. Use a rated module, reject invalid readings, obey its sample interval, and send validated readings to a configured cloud endpoint. The demonstration sends local simulated samples instead of contacting a real server.',
 components:['ESP32','DHT11 3.3 V-compatible module','Wi-Fi network (simulated)','ThingSpeak-style dashboard'],
 pins:[pin('DHT VCC','3V3','Use a 3.3 V-compatible module','power'),pin('DHT GND','GND','','ground'),pin('DHT DATA','GPIO4','Pull-up to 3.3 V if bare sensor')],
 formula:'ΔT = T − limit; HIGH when T ≥ limit; RH is relative humidity (%) not absolute water content.',
 safety:'Do not use DHT11 outside its rated range. Never publish real Wi-Fi passwords or API keys.',
 fields:[r('temperature','Workshop air temperature',30,15,50,1,'°C'),r('humidity','Relative humidity',60,20,90,1,'%'),c('network','Wi-Fi link','Connected',['Connected','Disconnected']),c('fault','Sensor signal','Valid',['Valid','Invalid'])],
 code:code('Arduino C++',`#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>
#define DHT_PIN 4
#define DHT_TYPE DHT11
const int TEMP_LIMIT = 35; // change 20–45
DHT dht(DHT_PIN, DHT_TYPE);
void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin("YOUR_SSID", "YOUR_PASSWORD");
}
void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (!isnan(t) && !isnan(h)) {
    Serial.println(t >= TEMP_LIMIT ? "HIGH" : "NORMAL");
    if (WiFi.status() == WL_CONNECTED) {
      HTTPClient http;
      String url = "https://api.thingspeak.com/update?api_key=YOUR_WRITE_KEY";
      url += "&field1=" + String(t) + "&field2=" + String(h);
      http.begin(url);
      http.GET();
      http.end();
    }
  }
  delay(20000); // configure service's allowed interval
}`,[{name:'TEMP_LIMIT',value:35,min:20,max:45,step:1,unit:'°C'}]),
 tests:['Select valid 30 °C and Wi-Fi connected.','Increase above temperature limit; identify HIGH.','Disconnect network or select invalid signal; confirm no new cloud sample.'],
 trace:['Initialize DHT11 and Wi-Fi.','Read T and RH, check for invalid sample.','Compare T with configured limit.','If network is available publish to the mock cloud channel.'],
 questions:[q('Relative humidity is measured in…',['Pa','%','rpm'],1,'RH is the percentage of saturation at the current temperature.'),q('What should happen to an invalid DHT reading?',['Publish it as zero','Reject it and show an error','Increase fan speed immediately'],1,'An invalid reading must not be treated as a meaningful value.')]
},
{
 id:'04',name:'LED control through web server',short:'Web server + LED',app:'Remote inspection lamp',board:'ESP8266 NodeMCU',family:'esp8266',type:'web',
 aim:'Control a model inspection lamp from a browser and obtain actual output feedback.',
 concept:'The ESP8266 can host a local web server. A browser sends a request to an endpoint, the controller updates a GPIO and responds with its state. The page in this simulator represents a virtual device, not a real remote machine.',
 components:['ESP8266 NodeMCU','External LED + resistor','Wi-Fi (simulated)','Virtual browser'],
 pins:[pin('LED anode via resistor','GPIO2 / D4','External LED active HIGH'),pin('LED cathode','GND','','ground')],
 formula:'Output = requested state when request is received; status feedback = actual GPIO state.',
 safety:'Use an external LED. GPIO2 is a boot-strapping pin: verify hardware boot requirements. No actual network commands or machinery are controlled.',
 fields:[c('network','Wi-Fi link','Connected',['Connected','Disconnected']),c('command','Virtual browser request','OFF',['OFF','ON'])],
 code:code('Arduino C++',`#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
const int LED_PIN = 2;
const int SAMPLE_MS = 500; // change 200–1500
ESP8266WebServer server(80);
bool on = false;
void setup() {
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  WiFi.begin("YOUR_SSID", "YOUR_PASSWORD");
  server.on("/on", [](){on=true; digitalWrite(LED_PIN,HIGH); server.send(200,"text/plain","ON");});
  server.on("/off", [](){on=false; digitalWrite(LED_PIN,LOW); server.send(200,"text/plain","OFF");});
  server.on("/", [](){server.send(200,"text/html",String(on?"ON":"OFF")+" <a href='/on'>ON</a> <a href='/off'>OFF</a>");});
  server.begin();
}
void loop() {
  server.handleClient();
  delay(SAMPLE_MS);
}`,[{name:'SAMPLE_MS',value:500,min:200,max:1500,step:100,unit:'ms'}]),
 tests:['Send ON and verify actual lamp state.','Send OFF and verify output.','Disconnect Wi-Fi; change request and observe last accepted state.'],
 trace:['Initialize GPIO and start HTTP server.','Read incoming virtual browser request.','Accept it only if connected.','Return feedback from current GPIO state.'],
 questions:[q('Why should a web page show actual output status?',['It proves the browser icon was clicked','It confirms controller feedback','It eliminates all safety requirements'],1,'Request and actual device state may differ.'),q('What happens to a new request if the network is disconnected?',['It cannot reach the device','The device is necessarily OFF','It increases supply voltage'],0,'Existing output may retain its last state.')]
},
{
 id:'05',name:'Soil moisture + DHT11 with Blynk',short:'Moisture + Blynk',app:'Smart irrigation condition monitor',board:'ESP8266 NodeMCU',family:'esp8266',type:'soil',
 aim:'Calibrate an analog moisture input and transmit wetness, air temperature and humidity.',
 concept:'Moisture module ADC readings are mapped to relative wetness using dry and wet reference points. The simulated Blynk dashboard shows the resulting wetness and climate values. A reading is not a scientifically calibrated volumetric moisture measurement.',
 components:['ESP8266 NodeMCU','Soil moisture module','DHT11','Blynk-style dashboard'],
 pins:[pin('Soil VCC','3V3','','power'),pin('Soil GND','GND','','ground'),pin('Soil analog OUT','A0','Check board A0 voltage range; use suitable scaling'),pin('DHT VCC','3V3','','power'),pin('DHT GND','GND','','ground'),pin('DHT DATA','GPIO4 / D2')],
 formula:'Wetness (%) = clamp[(dry ADC − reading)/(dry ADC − wet ADC) × 100, 0, 100].',
 safety:'Keep electronics dry. Confirm A0 input limit (board variants differ) and use a compatible module/voltage divider. Real credentials are placeholders.',
 fields:[r('adc','Soil ADC reading',590,100,1000,10,'counts'),r('temperature','Air temperature',29,15,50,1,'°C'),r('humidity','Relative humidity',52,20,90,1,'%'),c('network','Wi-Fi link','Connected',['Connected','Disconnected'])],
 code:code('Arduino C++',`#define BLYNK_TEMPLATE_ID "YOUR_TEMPLATE_ID"
#define BLYNK_TEMPLATE_NAME "Irrigation"
#define BLYNK_AUTH_TOKEN "YOUR_DEVICE_TOKEN"
#include <ESP8266WiFi.h>
#include <BlynkSimpleEsp8266.h>
#include <DHT.h>
const int DRY_ADC = 850;  // change 650–1000
const int WET_ADC = 300;  // change 100–500
const int DRY_LIMIT = 30; // change 10–80
DHT dht(4,DHT11);
BlynkTimer timer;
void readSensors() {
  int raw = analogRead(A0);
  float wet = constrain(100.0*(DRY_ADC-raw)/(DRY_ADC-WET_ADC),0,100);
  float t = dht.readTemperature(), h = dht.readHumidity();
  Serial.println(wet < DRY_LIMIT ? "DRY" : "NORMAL");
  if (Blynk.connected() && !isnan(t) && !isnan(h)) {
    Blynk.virtualWrite(V0, wet);
    Blynk.virtualWrite(V1, t);
    Blynk.virtualWrite(V2, h);
  }
}
void setup() {
  Serial.begin(115200); dht.begin();
  Blynk.begin(BLYNK_AUTH_TOKEN, "YOUR_SSID", "YOUR_PASSWORD");
  timer.setInterval(2000L, readSensors);
}
void loop() { Blynk.run(); timer.run(); }`,[{name:'DRY_ADC',value:850,min:650,max:1000,step:10,unit:'counts'},{name:'WET_ADC',value:300,min:100,max:500,step:10,unit:'counts'},{name:'DRY_LIMIT',value:30,min:10,max:80,step:5,unit:'%'}]),
 tests:['Set ADC to dry reference and record 0%.','Set ADC to wet reference and record 100%.','Test intermediate ADC, change threshold and compare status.'],
 trace:['Read A0 and DHT11.','Apply dry/wet two-point calibration.','Compare calibrated wetness with target.','Publish wetness, temperature and humidity to mock Blynk.'],
 questions:[q('Why calibrate the dry and wet ADC references?',['ADC count alone is not a moisture percentage','To raise supply voltage','To configure Wi-Fi faster'],0,'A two-point calibration establishes the relative scale.'),q('At dry ADC = 850 and wet ADC = 300, reading 575 corresponds to…',['0%','50%','100%'],1,'(850−575)/(850−300)=0.5.')]
},
{
 id:'06',name:'LDR-controlled LED',short:'LDR + light control',app:'Energy-saving inspection station',board:'Raspberry Pi Pico',family:'pico',type:'ldr',
 aim:'Read an analog light-dependent resistor module and turn on a lamp in low light.',
 concept:'An LDR changes resistance with illumination. A voltage-divider module provides an analog voltage to ADC0. This lab models a bright-high voltage divider; a reversed divider would need reversed logic. MicroPython read_u16 returns scaled 0–65535.',
 components:['Raspberry Pi Pico','LDR analog module','LED + resistor','MicroPython / Thonny'],
 pins:[pin('LDR VCC','3V3','','power'),pin('LDR GND','GND','','ground'),pin('LDR OUT','GP26 / ADC0'),pin('LED anode via resistor','GP15'),pin('LED cathode','GND','','ground')],
 formula:'V = 3.3 × ADC/65535; lamp ON when ADC < threshold.',
 safety:'Pico GPIO and ADC are 3.3 V only; keep the module voltage within range.',
 fields:[r('light','Illumination (relative)',65,0,100,1,'%')],
 code:code('MicroPython',`from machine import Pin, ADC
from time import sleep
LIMIT = 30000  # change 10000–50000
ldr = ADC(26)
led = Pin(15, Pin.OUT)
while True:
    raw = ldr.read_u16()
    led.value(raw < LIMIT)
    print("ADC", raw, "V", raw*3.3/65535)
    sleep(0.5)`,[{name:'LIMIT',value:30000,min:10000,max:50000,step:1000,unit:'ADC counts'}]),
 tests:['Make the station dark and observe lamp ON.','Make it bright and observe lamp OFF.','Change LIMIT and find the new switching point.'],
 trace:['Configure ADC0 and GPIO15.','Read the modeled analog voltage.','Compare ADC value to threshold.','Update lamp and print voltage.'],
 questions:[q('Which Pico pin is used for ADC0?',['GP26','GP15','GP5'],0,'GP26 is ADC0.'),q('At ADC value 32768, approximate voltage is…',['0 V','1.65 V','5 V'],1,'The 16-bit scaled half-range is about 1.65 V.')]
},
{
 id:'07',name:'Ultrasonic distance with OLED',short:'HC-SR04 + OLED',app:'Non-contact tank level and clearance',board:'Raspberry Pi Pico',family:'pico',type:'ultra',
 aim:'Convert ultrasonic time-of-flight to distance and display it on I²C OLED.',
 concept:'The sensor sends an ultrasonic pulse; echo travel time includes the outward and return journey. Distance is half the sound speed multiplied by measured time. A tank of known depth gives fill level from the air gap. This teaching model assumes a target with clean reflection.',
 components:['Raspberry Pi Pico','HC-SR04 (5 V supply)','Echo level shifter / divider','SSD1306 I²C OLED'],
 pins:[pin('HC-SR04 VCC','5V / VBUS','USB-powered 5 V sensor supply','power'),pin('HC-SR04 GND','GND','','ground'),pin('HC-SR04 TRIG','GP5'),pin('HC-SR04 ECHO via divider','GP6','5 V ECHO must be reduced to safe 3.3 V logic'),pin('OLED VCC','3V3','','power'),pin('OLED GND','GND','','ground'),pin('OLED SDA','GP16 / SDA'),pin('OLED SCL','GP17 / SCL')],
 formula:'d (cm) = t_echo (µs) × 0.0343 / 2; level (%) = 100 × (100 cm − d)/100 for this model tank.',
 safety:'Use a verified echo divider or logic-level shifter before GP6. Keep electrical hardware dry and share ground.',
 fields:[r('distance','Air gap / target distance',55,2,100,1,'cm'),c('echo','Reflection','Good',['Good','No echo'])],
 code:code('MicroPython',`from machine import Pin, I2C, time_pulse_us
from time import sleep, sleep_us
from ssd1306 import SSD1306_I2C
SOUND_CM_US = 0.0343 # change 0.0330–0.0355
trig = Pin(5, Pin.OUT)
echo = Pin(6, Pin.IN)
oled = SSD1306_I2C(128,64,I2C(0,sda=Pin(16),scl=Pin(17)))
while True:
    trig.value(0); sleep_us(2)
    trig.value(1); sleep_us(10); trig.value(0)
    pulse = time_pulse_us(echo,1,30000)
    oled.fill(0)
    if pulse < 0:
        oled.text("NO ECHO",0,0)
    else:
        distance = pulse*SOUND_CM_US/2
        oled.text("{:.1f} cm".format(distance),0,0)
        print(distance)
    oled.show()
    sleep(0.5)`,[{name:'SOUND_CM_US',value:.0343,min:.033,max:.0355,step:.0001,unit:'cm/µs'}]),
 tests:['Move target to 20 cm and compare pulse and distance.','Move to 80 cm and calculate tank fill.','Select No echo; verify invalid output rather than false zero.'],
 trace:['Send a 10 μs trigger pulse.','Measure round-trip echo duration.','Compute distance or reject a timeout.','Update OLED and compute model tank level.'],
 questions:[q('Why divide echo travel distance by two?',['Two sensors present','Pulse travels out and back','To reduce supply voltage'],1,'The echo measures the round trip.'),q('Is direct 5 V ECHO to Pico GP6 appropriate?',['Yes','No, protect 3.3 V GPIO','Only when using I²C'],1,'Pico inputs are not 5 V tolerant.')]
},
{
 id:'08',name:'Pico internal temperature + OLED',short:'Chip temperature',app:'Controller enclosure heat monitoring',board:'Raspberry Pi Pico',family:'pico',type:'chip',
 aim:'Read the internal RP2040 temperature sensor and show the estimated chip temperature.',
 concept:'ADC4 measures the internal silicon temperature sensor. Convert scaled ADC to voltage and use the nominal RP2040 conversion. Internal temperature is chip temperature, not a direct ambient or motor-bearing temperature measurement.',
 components:['Raspberry Pi Pico (RP2040)','SSD1306 I²C OLED','MicroPython / Thonny'],
 pins:[pin('OLED VCC','3V3','','power'),pin('OLED GND','GND','','ground'),pin('OLED SDA','GP16 / SDA'),pin('OLED SCL','GP17 / SCL')],
 formula:'T (°C) = 27 − (V − 0.706)/0.001721; V = raw × 3.3 / 65535.',
 safety:'Use this as a trend indicator only. Do not heat a real controller beyond its operating conditions.',
 fields:[r('ambient','Enclosure air temperature',25,15,45,1,'°C'),r('load','Controller compute workload',30,0,100,5,'%')],
 code:code('MicroPython',`from machine import ADC, Pin, I2C
from time import sleep
from ssd1306 import SSD1306_I2C
TEMP_LIMIT = 45 # change 30–65
adc = ADC(4)
oled = SSD1306_I2C(128,64,I2C(0,sda=Pin(16),scl=Pin(17)))
while True:
    v = adc.read_u16()*3.3/65535
    temp = 27-(v-0.706)/0.001721
    oled.fill(0)
    oled.text("{:.1f} C".format(temp),0,0)
    oled.text("HIGH" if temp >= TEMP_LIMIT else "NORMAL",0,16)
    oled.show()
    print(temp)
    sleep(0.5)`,[{name:'TEMP_LIMIT',value:45,min:30,max:65,step:1,unit:'°C'}]),
 tests:['Set a low workload; observe stable chip estimate.','Increase workload and step through time.','Reduce workload and compare cooling trend.'],
 trace:['Initialize internal ADC4 and OLED I²C.','Estimate chip heating from the virtual enclosure model.','Compute ADC voltage and nominal temperature.','Compare limit, update OLED.'],
 questions:[q('What temperature does ADC4 represent?',['Air temperature exactly','RP2040 chip temperature','Bearing temperature'],1,'The internal sensor estimates die temperature.'),q('Why use I²C for an OLED?',['Two shared communication lines','Only one digital output','Measures torque'],0,'I²C uses SDA and SCL.')]
},
{
 id:'09',name:'PIR motion detection',short:'PIR motion detector',app:'Workshop occupancy and ventilation demand',board:'Raspberry Pi Pico',family:'pico',type:'pir',
 aim:'Detect changes in infrared radiation using a PIR sensor and report motion in Python.',
 concept:'A passive infrared sensor responds to changes in thermal infrared radiation. A typical module keeps its output HIGH for a hold interval and then resets. Motion is not proof of continuous presence; a stationary person may not retrigger it.',
 components:['Raspberry Pi Pico','PIR sensor module','MicroPython / Thonny','Serial console'],
 pins:[pin('PIR VCC','5V / VBUS','Use a compatible module; confirm supply rating','power'),pin('PIR GND','GND','','ground'),pin('PIR OUT','GP15','Confirm 3.3 V logic output')],
 formula:'Motion detected = digital input HIGH; output hold depends on module adjustment.',
 safety:'This is an occupancy demand indicator, not a certified security or personnel safety device. Check the output voltage.',
 fields:[c('motion','Person moving in detection zone','No motion',['No motion','Motion']),r('hold','Module hold duration',3,1,8,1,'s')],
 code:code('MicroPython',`from machine import Pin
from time import sleep
SAMPLE_S = 0.5  # change 0.2–1.5
pir = Pin(15, Pin.IN)
while True:
    if pir.value():
        print("MOTION")
    else:
        print("NO MOTION")
    sleep(SAMPLE_S)`,[{name:'SAMPLE_S',value:.5,min:.2,max:1.5,step:.1,unit:'s'}]),
 tests:['Observe the idle zone.','Trigger motion; observe HIGH and hold.','Remove motion and step until hold interval expires.'],
 trace:['Configure GP15 as digital input.','Read modeled PIR output and hold time.','Classify motion HIGH/LOW.','Print status to MicroPython console.'],
 questions:[q('PIR stands for…',['Passive infrared','Pressure input resistor','Pulse induction relay'],0,'It detects changes in infrared radiation.'),q('Can a PIR always detect a stationary person?',['Yes','No','Only with OLED'],1,'PIR detects changes in infrared radiation.')]
}
];
const boards={uno:['D13','D11','D7','D2','D8','5V','3V3','GND'],esp32:['GPIO4','GPIO25','GPIO26','GPIO27','GPIO18','GPIO21','3V3','5V','GND'],esp8266:['GPIO2 / D4','GPIO4 / D2','GPIO5 / D1','GPIO12 / D6','A0','3V3','GND'],pico:['GP5','GP6','GP15','GP16 / SDA','GP17 / SCL','GP26 / ADC0','GP27 / ADC1','3V3','5V / VBUS','GND']};
const projectRows=[
['Smart production counter with target tracking','Production','ESP32 · IR · LED','Count model parts once per passage; compare actual and target counts; report achievement percentage.',2],
['Machine utilization and idle-time logger','Production','Arduino · switch · LED','Log RUN and idle durations; calculate utilization for a test shift.',1],
['Conveyor jam detection and recovery monitor','Production','ESP32 · IR · buzzer · LED','Distinguish sustained blockage from transients; report recovery time.',2],
['Non-contact dimensional sorting station','Production','Pico · HC-SR04 · OLED','Measure model part heights against a fixed reference; classify and verify with a ruler.',7],
['Assembly station cycle-time analyzer','Production','ESP32 · IR','Time repeated part arrivals; calculate mean cycle time and hourly production rate.',2],
['Smart tool inventory check','Production','ESP32 · IR · LED','Detect missing/returned tools; log removal duration and overdue reminder.',2],
['Digital machine guard interlock demonstrator','Production','Arduino · two switches · LEDs · buzzer','Model guard and run signals; prevent simulated run when guard is open. Not a safety interlock.',1],
['Motor bearing vibration condition monitor','Maintenance','ESP32 · accelerometer · approved enclosed rig','Compare RMS acceleration under two safe conditions; plot trend and set a demonstration alert.',3],
['Shaft rotational speed and deviation monitor','Maintenance','ESP32 · reflective IR · guarded motor rig','Count pulses from marked model, calculate RPM, flag deviation.',2],
['Machine maintenance service reminder','Maintenance','Arduino · switch · LED','Track model run time; flag service and verify simulated maintenance reset.',1],
['Controller enclosure overheating trend logger','Maintenance','Pico · internal temperature · OLED','Compare chip-temperature trend at idle and workload; flag limit.',8],
['Remote maintenance request and acknowledgement','Maintenance','ESP8266 · web server · LED','Build request/acknowledgement page; log request and response time.',4],
['Compressed-air leak investigation','Maintenance','ESP32 · pressure sensor · approved low-pressure rig','Compare simulated pressure-decay conditions using measured data.',3],
['Load monitoring for a lifting fixture model','Maintenance','ESP32 · load cell · HX711','Calibrate against known masses; show stationary fixture load trend and warning.',3],
['Workshop thermal comfort dashboard','Thermal','ESP32 · DHT11 · cloud','Compare temperature and RH at two locations; display comfort band.',3],
['Insulation effectiveness comparison','Thermal','ESP32 · DHT11 · approved boxes','Compare air-temperature decay in insulated and uninsulated boxes; plot curves.',3],
['Automatic cooling-fan controller model','Thermal','ESP32 · DHT11 · LED / approved driver','Implement two thresholds with hysteresis; record simulated fan time.',3],
['HVAC filter service indicator model','Thermal','ESP32 · differential pressure sensor · guarded fan','Compare clean and obstructed filter pressure drop at fixed fan setting.',3],
['Drying chamber humidity trend monitor','Thermal','ESP32 · DHT11 · cloud','Measure model chamber humidity trend and target band.',3],
['Solar air-heater performance monitor','Thermal','ESP32 · two compatible temperature sensors','Measure inlet and outlet temperature difference over time.',3],
['Cold storage door-open alarm and logger','Thermal','ESP32 · DHT11 · switch · LED','Log door-open time and temperature change at safe room temperature.',3],
['Smart water tank level and overflow alert','Fluid','Pico · HC-SR04 · OLED','Calibrate empty/full distance; calculate percentage; test high and low alerts.',7],
['Water consumption and leakage monitor','Fluid','ESP32 · flow sensor · approved low-pressure rig','Calibrate pulses with known volume; determine flow, cumulative volume and unexpected flow.',7],
['Automatic irrigation moisture band controller','Fluid','ESP8266 · soil sensor · Blynk · LED','Calibrate wetness; issue pump demand bands and show trend (LED only).',5],
['Rainwater storage capacity monitor','Fluid','Pico · HC-SR04 · OLED','Estimate volume using tank dimensions, compare actual added volume.',7],
['Pump dry-run protection demonstrator','Fluid','ESP32 · two switches · LED · buzzer','Block modeled pump demand when water is unavailable; verify reset.',1],
['Water distribution scheduling dashboard','Fluid','ESP8266 · web server · LEDs','Model two zones and log scheduled vs actual ON durations.',4],
['Smart irrigation water-demand trend','Fluid','ESP8266 · DHT11 · soil sensor · Blynk','Compare moisture loss over time in two conditions; suggest timing.',5],
['Vehicle parking assistance prototype','Automotive','Pico · HC-SR04 · OLED · buzzer','Measure clearance at several positions, assess error and warning bands.',7],
['Vehicle cabin environmental monitor','Automotive','ESP32 · DHT11 · cloud','Compare cabin model with/without ventilation; display trend and thresholds.',3],
['Automatic headlamp model with hysteresis','Automotive','Pico · LDR · LED','Calibrate bright/dark inputs; apply two thresholds and test gradual changes.',6],
['Vehicle slot occupancy and availability','Automotive','ESP32 · IR · LED · local web','Detect model vehicle presence and log occupied duration.',2],
['Smart workshop occupancy lighting','Energy','Pico · PIR · LDR · LED','Control lights with motion and low light; test timeout and estimated ON time.',9],
['Energy-saving inspection workstation','Energy','ESP8266 · web server · LDR · LED','Combine manual override and light-based automatic mode; compare operating time.',6],
['Automatic ventilation demand indicator','Energy','ESP32 · DHT11 · PIR · LED','Combine occupancy and temperature/humidity thresholds; test three demand conditions.',9]
];
